// Local imports
import {
  MAX_VIEWERS,
  type ViewerId,
  type ViewerLink,
  type ViewerMode,
  type ViewerRecord,
  type ViewersSnapshot,
} from "@ogw_internal/stores/viewers/types";
import {
  addToViewerStores,
  copyViewerView,
  disposeEveryViewerStores,
  disposeViewerStores,
  duplicateViewerStores,
} from "@ogw_internal/stores/viewers/viewer_stores";
import {
  cutLink,
  isDirectlyLinked,
  joinLink,
  leaveLinks,
  linkedViewers,
} from "@ogw_internal/stores/viewers/links";
import {
  followersToSync,
  propagateToLinkedViewers,
  syncFollowers,
} from "@ogw_internal/stores/viewers/camera_link";
// Third party imports
import { nextTick, ref, toRaw } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import { openViewer } from "@ogw_internal/stores/viewers/open_viewer";
import { useImportState } from "@ogw_internal/stores/viewers/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersLayout } from "@ogw_internal/stores/viewers/viewers_layout";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const viewerSchemas = viewer_schemas.opengeodeweb_viewer.viewer;

// An unknown id would create the stores of a viewer that does not exist
function assertViewer(viewers: readonly ViewerRecord[], viewerId: ViewerId): void {
  if (!viewers.some((viewer) => viewer.id === viewerId)) {
    throw new Error(`Unknown viewer: ${viewerId}`);
  }
}

// A new viewer takes the lowest number no open viewer shows: its name, unlike its id, is reused
function freeViewerName(openViewers: readonly ViewerRecord[]): string {
  const names = new Set(openViewers.map((viewer) => viewer.name));
  let number = 1;
  while (names.has(`Viewer ${number}`)) {
    number += 1;
  }
  return `Viewer ${number}`;
}

// The only place that adds data to viewers: an imported data shows in every viewer
export const useViewersStore = defineStore("viewers", () => {
  const viewers = ref<ViewerRecord[]>([]);
  const contents = ref<Record<ViewerId, DataId[]>>({});
  const links = ref<ViewerLink[]>([]);
  // Viewer ids are never reused: viewer_<counter>
  const counter = ref(0);
  const importState = useImportState(viewers);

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

  // The viewer is prepared before it is shown: its views mount as soon as it is listed
  async function newViewer(prepare?: (viewerId: ViewerId) => void): Promise<ViewerId> {
    counter.value += 1;
    const viewerId = `viewer_${counter.value}`;
    const view_id = await openViewer(viewerId);
    prepare?.(viewerId);
    viewers.value.push({ id: viewerId, name: freeViewerName(viewers.value), view_id });
    contents.value[viewerId] = [];
    return viewerId;
  }

  // A new viewer duplicates a source viewer, given by the caller: it shows the same data
  async function createViewer(mode: ViewerMode, sourceId: ViewerId): Promise<ViewerId> {
    if (viewers.value.length >= MAX_VIEWERS) {
      throw new Error(`A project shows at most ${MAX_VIEWERS} viewers`);
    }
    assertViewer(viewers.value, sourceId);
    const viewerId = await newViewer((newViewerId) => {
      copyViewerView(sourceId, newViewerId);
    });
    const content = [...(contents.value[sourceId] ?? [])];
    contents.value[viewerId] = content;
    await duplicateViewerStores(sourceId, viewerId, content);
    if (mode === "duplicate_linked") {
      links.value = joinLink(links.value, sourceId, viewerId);
    }
    return viewerId;
  }

  async function closeViewer(viewerId: ViewerId): Promise<void> {
    assertViewer(viewers.value, viewerId);
    if (viewers.value.length <= 1) {
      throw new Error("The last viewer cannot be closed");
    }
    const followers = followersToSync(viewerId, linkedViewers(links.value, viewerId));
    // A camera synced by a linked viewer while this one closes must not reach it once deleted
    links.value = leaveLinks(links.value, viewerId);
    // Unlisted before anything is disposed: its views unmount first, and nothing asks the stores of a viewer that is
    // Being closed (a store opened again would stay registered, and be saved in the projects)
    viewers.value = viewers.value.filter((viewer) => viewer.id !== viewerId);
    Reflect.deleteProperty(contents.value, viewerId);
    await nextTick();
    await disposeViewerStores(viewerId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_viewer,
      params: { viewer_id: viewerId },
    });
    await syncFollowers(followers);
  }

  // The viewer keeps what it shows and diverges from its group
  function unlink(viewerId: ViewerId): void {
    links.value = leaveLinks(links.value, viewerId);
  }

  // The viewers linked on camera take the z-scaling and the camera of the viewer, without propagating them back
  async function propagateCamera(viewerId: ViewerId): Promise<void> {
    await propagateToLinkedViewers(linkedViewers(links.value, viewerId), viewerId);
  }

  // The direct link between two viewers comes or goes, their other links stay: a new link gives the other viewer,
  // And every viewer it reaches, the camera of the viewer
  async function toggleSync(viewerId: ViewerId, otherId: ViewerId): Promise<void> {
    assertViewer(viewers.value, viewerId);
    assertViewer(viewers.value, otherId);
    if (isDirectlyLinked(links.value, viewerId, otherId)) {
      links.value = cutLink(links.value, viewerId, otherId);
      return;
    }
    links.value = joinLink(links.value, viewerId, otherId);
    await propagateCamera(viewerId);
  }

  const viewersLayout = useViewersLayout({
    viewers,
    links,
    createViewer,
    closeViewer,
    propagateCamera,
  });

  function exportStores(): ViewersSnapshot {
    return {
      viewers: viewers.value,
      contents: contents.value,
      links: links.value,
      counter: counter.value,
    };
  }

  function clear(): void {
    viewers.value = [];
    contents.value = {};
    links.value = [];
    counter.value = 0;
    importState.pendingImports.value = [];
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
    return newViewer();
  }

  return {
    viewers,
    contents,
    links,
    counter,
    ...importState,
    createViewer,
    closeViewer,
    addData,
    unlink,
    toggleSync,
    ...viewersLayout,
    propagateCamera,
    exportStores,
    importStores,
    closeEveryViewer,
    resetViewers,
    clear,
  };
});

export type { ViewerId, ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
