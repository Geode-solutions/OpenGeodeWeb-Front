// Local imports
import { addToViewerStores, disposeEveryViewerStores } from "./viewer_stores";
// Third party imports
import { type Ref, nextTick, toRaw } from "vue";
import type { ViewerId, ViewersSnapshot } from "./types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { PendingImport } from "./import_state";
import type { ViewersState } from "./viewer_lifecycle";
import { openViewer } from "./open_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

interface ViewersBulk {
  addData: (dataId: DataId) => Promise<void>;
  clear: () => void;
  closeEveryViewer: () => Promise<void>;
  importStores: (snapshot: ViewersSnapshot) => Promise<void>;
  resetViewers: () => Promise<ViewerId>;
}

// The actions on every viewer at once. They are not queued: the viewers store runs them one after the other
function useViewersBulk(
  state: ViewersState,
  pendingImports: Ref<PendingImport[]>,
  newViewer: () => Promise<ViewerId>,
): ViewersBulk {
  const { viewers, contents, links, counter } = state;

  // The data is added to every viewer that does not show it yet. It is listed in a viewer once the viewer holds it:
  // A filter sent before would name a data the viewer does not know
  async function addData(dataId: DataId): Promise<void> {
    const targets = viewers.value
      .map((viewer) => viewer.id)
      .filter((targetId) => !(contents.value[targetId] ?? []).includes(dataId));
    await Promise.all(
      targets.map(async (targetId) => {
        await addToViewerStores(targetId, dataId);
        contents.value[targetId] = [...(contents.value[targetId] ?? []), dataId];
      }),
    );
  }

  function clear(): void {
    viewers.value = [];
    contents.value = {};
    links.value = [];
    counter.value = 0;
    pendingImports.value = [];
  }

  // The viewers are closed on the front before the viewer drops them: their views would still ask for renders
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
    viewers.value = await Promise.all(
      snapshot.viewers.map(async (viewer) => {
        const view_id = await openViewer(viewer.id);
        return { id: viewer.id, name: viewer.name, view_id };
      }),
    );
    contents.value = Object.fromEntries(viewers.value.map((viewer) => [viewer.id, []]));
    links.value = structuredClone(toRaw(snapshot.links));
    counter.value = snapshot.counter;
  }

  // The viewer may hold the viewers of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from viewer_1 alone
  async function resetViewers(): Promise<ViewerId> {
    await closeEveryViewer();
    await useViewerStore().request({ schema: viewerSchemas.reset_viewers, params: {} });
    const viewerId = await newViewer();
    return viewerId;
  }

  return { addData, clear, closeEveryViewer, importStores, resetViewers };
}

export type { ViewersBulk };
export { useViewersBulk };
