// Local imports
import {
  addToViewerStores,
  disposeEveryViewerStores,
  removeFromViewerStores,
} from "./viewer_stores";
// Third party imports
import type { ViewerId, ViewerRecord, ViewersSnapshot } from "./types";
import { deleteViewer, openViewer } from "./open_viewer";
import { nextTick, toRaw } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ImportState } from "./import_state";
import type { ViewersState } from "./viewer_lifecycle";
import { afterViewersReset } from "@ogw_front/composables/viewer_reset";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// The viewer drops every viewer, and brings back its own highlight colors, shared by every viewer
async function resetViewerViewers(): Promise<void> {
  const viewerStore = useViewerStore();
  await viewerStore.request({ schema: viewerSchemas.reset_viewers, params: {} });
  await afterViewersReset(viewerStore.request);
}

interface ViewersBulk {
  addData: (dataId: DataId) => Promise<void>;
  clear: () => void;
  closeEveryViewer: () => Promise<void>;
  importStores: (snapshot: ViewersSnapshot) => Promise<void>;
  removeData: (dataId: DataId) => Promise<void>;
  resetViewers: () => Promise<ViewerId>;
}

// When one viewer fails to open, the others are deleted again: no viewer stays in the viewer without being listed
async function openSnapshotViewers(snapshot: ViewersSnapshot): Promise<ViewerRecord[]> {
  const opening = await Promise.allSettled(
    snapshot.viewers.map(async (viewer) => {
      const view_id = await openViewer(viewer.id);
      return { id: viewer.id, name: viewer.name, view_id };
    }),
  );
  const opened = opening
    .filter(
      (result): result is PromiseFulfilledResult<ViewerRecord> => result.status === "fulfilled",
    )
    .map((result) => result.value);
  const failure = opening.find((result) => result.status === "rejected");
  if (failure === undefined) {
    return opened;
  }
  await Promise.allSettled(
    opened.map(async (viewer) => {
      await deleteViewer(viewer.id);
    }),
  );
  if (failure.reason instanceof Error) {
    throw failure.reason;
  }
  throw new Error("A viewer of the project failed to open");
}

// The actions on every viewer at once. They are not queued: the viewers store does it, see viewers_actions
function useViewersBulk(
  state: ViewersState,
  importState: ImportState,
  newViewer: () => Promise<ViewerId>,
): ViewersBulk {
  const { viewers, viewerIdList, contents, links, counter } = state;

  // The data is added to every viewer that does not show it yet. It is listed in a viewer once the viewer holds it:
  // A filter sent before would name a data the viewer does not know. When one fails, the others are waited for: the
  // Data may then be removed from them all
  async function addToEveryViewer(dataId: DataId): Promise<void> {
    const targets = viewerIdList.value.filter(
      (targetId) => !(contents.value[targetId] ?? []).includes(dataId),
    );
    const adds = targets.map(async (targetId) => {
      await addToViewerStores(targetId, dataId);
      contents.value[targetId] = [...(contents.value[targetId] ?? []), dataId];
    });
    await Promise.allSettled(adds);
    await Promise.all(adds);
  }

  // Several data are added at the same time, but each one once: asked again meanwhile, its add is shared
  const adding = new Map<DataId, Promise<void>>();
  async function addData(dataId: DataId): Promise<void> {
    const pending = adding.get(dataId);
    if (pending !== undefined) {
      await pending;
      return;
    }
    const started = addToEveryViewer(dataId);
    adding.set(dataId, started);
    try {
      await started;
    } finally {
      adding.delete(dataId);
    }
  }

  // Every viewer drops the data, the ones that failed to add it too: their tree may list it
  async function removeData(dataId: DataId): Promise<void> {
    importState.markAsSeen(dataId);
    await Promise.all(
      viewerIdList.value.map(async (viewerId) => {
        contents.value[viewerId] = (contents.value[viewerId] ?? []).filter(
          (shownId) => shownId !== dataId,
        );
        await removeFromViewerStores(viewerId, dataId);
      }),
    );
  }

  function clear(): void {
    viewers.value = [];
    contents.value = {};
    links.value = [];
    counter.value = 0;
    importState.pendingImports.value = [];
    importState.forgetLastImport();
  }

  // The viewers are closed on the front before the viewer drops them: their views would still ask for renders.
  // The viewer is not told: the caller must then have it drop its viewers (reset_viewers, or a project import),
  // Before any viewer is opened again under the same ids
  async function closeEveryViewer(): Promise<void> {
    const closing = [...viewers.value];
    // Unlisted before anything is disposed, like a single closed viewer: one failing disposal still clears them
    clear();
    await nextTick();
    await disposeEveryViewerStores(closing);
  }

  // The viewers of a project are created again, empty: its data are added to them by addData
  async function importStores(snapshot: ViewersSnapshot): Promise<void> {
    await closeEveryViewer();
    viewers.value = await openSnapshotViewers(snapshot);
    contents.value = Object.fromEntries(viewerIdList.value.map((viewerId) => [viewerId, []]));
    links.value = structuredClone(toRaw(snapshot.links));
    counter.value = snapshot.counter;
  }

  // The viewer may hold the viewers of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from viewer_1 alone
  async function resetViewers(): Promise<ViewerId> {
    await closeEveryViewer();
    await resetViewerViewers();
    const viewerId = await newViewer();
    return viewerId;
  }

  return { addData, clear, closeEveryViewer, importStores, removeData, resetViewers };
}

export type { ViewersBulk };
export { useViewersBulk };
