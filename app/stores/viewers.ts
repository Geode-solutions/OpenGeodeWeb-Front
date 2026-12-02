// Local imports
import {
  INITIAL_VIEWER_ID,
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
  deleteHiddenFromProject,
  disposeEveryViewerStores,
  disposeViewerStores,
  duplicateViewerStores,
} from "@ogw_internal/stores/viewers/viewer_stores";
import {
  followersToSync,
  propagateToLinkedViewers,
  syncFollowers,
} from "@ogw_internal/stores/viewers/camera_link";
import { joinLink, leaveLinks, linkedViewers } from "@ogw_internal/stores/viewers/links";
// Third party imports
import { ref, toRaw } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import { forgetOrientationMarker } from "@ogw_front/composables/orientation_overlay";
import { openViewer } from "@ogw_internal/stores/viewers/open_viewer";
import { useImportState } from "@ogw_internal/stores/viewers/import_state";
import { useViewerStore } from "@ogw_front/stores/viewer";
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

// The only place that knows the content links: data are added to viewers here
export const useViewersStore = defineStore("viewers", () => {
  const viewers = ref<ViewerRecord[]>([]);
  const contents = ref<Record<ViewerId, DataId[]>>({});
  const links = ref<ViewerLink[]>([]);
  const lastUsedViewerId = ref<ViewerId>(INITIAL_VIEWER_ID);
  // Viewer ids are never reused: viewer_<counter>
  const counter = ref(0);
  const importState = useImportState(viewers);

  // A viewer and the viewers linked to it on content, keeping those where the data is not shown yet
  function contentTargets(viewerId: ViewerId, dataId: DataId): ViewerId[] {
    return [viewerId, ...linkedViewers(links.value, viewerId, "content")].filter(
      (targetId) => !(contents.value[targetId] ?? []).includes(dataId),
    );
  }

  async function addData(viewerId: ViewerId, dataId: DataId): Promise<void> {
    const targets = contentTargets(viewerId, dataId);
    for (const targetId of targets) {
      contents.value[targetId] = [...(contents.value[targetId] ?? []), dataId];
    }
    await Promise.all(
      targets.map(async (targetId) => {
        await addToViewerStores(targetId, dataId);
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
      links.value = joinLink(links.value, sourceId, viewerId, ["camera", "content"]);
    }
    return viewerId;
  }

  async function closeViewer(viewerId: ViewerId): Promise<void> {
    assertViewer(viewers.value, viewerId);
    if (viewers.value.length <= 1) {
      throw new Error("The last viewer cannot be closed");
    }
    const followers = followersToSync(viewerId, linkedViewers(links.value, viewerId, "camera"));
    await disposeViewerStores(viewerId);
    await useViewerStore().request({
      schema: viewerSchemas.delete_viewer,
      params: { viewer_id: viewerId },
    });
    useViewerStore().forget_view_size(viewerId);
    forgetOrientationMarker(viewerId);
    links.value = leaveLinks(links.value, viewerId);
    await syncFollowers(followers);
    const closedContent = contents.value[viewerId] ?? [];
    viewers.value = viewers.value.filter((viewer) => viewer.id !== viewerId);
    Reflect.deleteProperty(contents.value, viewerId);
    if (lastUsedViewerId.value === viewerId) {
      lastUsedViewerId.value = viewers.value[0]?.id ?? INITIAL_VIEWER_ID;
    }
    await deleteHiddenFromProject(contents.value, closedContent);
  }

  // The viewer keeps what it shows and diverges from its group
  function unlink(viewerId: ViewerId): void {
    links.value = leaveLinks(links.value, viewerId);
  }

  // The viewers linked on camera take the z-scaling and the camera of the viewer, without propagating them back
  async function propagateCamera(viewerId: ViewerId): Promise<void> {
    await propagateToLinkedViewers(linkedViewers(links.value, viewerId, "camera"), viewerId);
  }

  function setLastUsed(viewerId: ViewerId): void {
    lastUsedViewerId.value = viewerId;
  }

  function exportStores(): ViewersSnapshot {
    return {
      viewers: viewers.value,
      contents: contents.value,
      links: links.value,
      lastUsedViewerId: lastUsedViewerId.value,
      counter: counter.value,
    };
  }

  function clear(): void {
    viewers.value = [];
    contents.value = {};
    links.value = [];
    lastUsedViewerId.value = INITIAL_VIEWER_ID;
    counter.value = 0;
    importState.pendingImports.value = [];
  }

  // The viewer viewers of a project are created again, empty: its data are added to them by addData
  async function importStores(snapshot: ViewersSnapshot): Promise<void> {
    await disposeEveryViewerStores(viewers.value);
    clear();
    viewers.value = await Promise.all(
      snapshot.viewers.map(async (viewer) => {
        const view_id = await openViewer(viewer.id);
        return { id: viewer.id, name: viewer.name, view_id };
      }),
    );
    contents.value = Object.fromEntries(viewers.value.map((viewer) => [viewer.id, []]));
    links.value = structuredClone(toRaw(snapshot.links));
    lastUsedViewerId.value = snapshot.lastUsedViewerId;
    counter.value = snapshot.counter;
  }

  // The viewer may hold the viewers of an earlier connection, after a reload or a reconnection: the viewer and the
  // Front start over from viewer_1 alone
  async function resetViewers(): Promise<ViewerId> {
    await useViewerStore().request({ schema: viewerSchemas.reset_viewers, params: {} });
    await disposeEveryViewerStores(viewers.value);
    clear();
    return newViewer();
  }

  return {
    viewers,
    contents,
    links,
    lastUsedViewerId,
    counter,
    ...importState,
    createViewer,
    closeViewer,
    addData,
    unlink,
    propagateCamera,
    setLastUsed,
    exportStores,
    importStores,
    resetViewers,
    clear,
  };
});

export type { ViewerId, ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
