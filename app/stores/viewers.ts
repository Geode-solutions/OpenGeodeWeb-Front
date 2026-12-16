// Local imports
import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import type {
  ViewerId,
  ViewerLink,
  ViewerRecord,
  ViewersSnapshot,
} from "@ogw_internal/stores/viewers/types";
import {
  cutLink,
  isDirectlyLinked,
  joinLink,
  leaveLinks,
} from "@ogw_internal/stores/viewers/links";
import { assertViewer } from "@ogw_internal/stores/viewers/viewer_lifecycle";
// Third party imports
import { computed, ref } from "vue";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { defineStore } from "pinia";
import { useCameraPropagation } from "@ogw_internal/stores/viewers/camera_link";
import { useImportState } from "@ogw_internal/stores/viewers/import_state";
import { useViewersActions } from "@ogw_internal/stores/viewers/viewers_actions";
import { useViewersLayout } from "@ogw_internal/stores/viewers/viewers_layout";
import { viewerSyncColor } from "@ogw_internal/stores/viewers/sync_colors";

// The only place that adds data to viewers: an imported data shows in every viewer
export const useViewersStore = defineStore("viewers", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first versioned one: a legacy state is read as is
  const migrations: Migrations = { 0: (state) => state };
  const viewers = ref<ViewerRecord[]>([]);
  const contents = ref<Record<ViewerId, DataId[]>>({});
  const links = ref<ViewerLink[]>([]);
  // Viewer ids are viewer_<counter>: a closed viewer never gives its id to the next one. The counter starts over
  // Only once every viewer is closed
  const counter = ref(0);
  const importState = useImportState(viewers);
  const viewerIdList = computed(() => viewers.value.map((viewer) => viewer.id));
  const actions = useViewersActions(
    { viewers, viewerIdList, contents, links, counter },
    importState.pendingImports,
  );
  const {
    addData,
    createViewer,
    closeViewer,
    closeEveryViewer,
    importStores,
    removeData,
    resetViewers,
    clear,
  } = actions;

  // The viewer keeps what it shows and diverges from its group
  function unlink(viewerId: ViewerId): void {
    links.value = leaveLinks(links.value, viewerId);
  }

  // Each sync group has its own color: the viewers of a group, and the bridge between two of them, wear it
  function syncColorOf(viewerId: ViewerId): string | undefined {
    return viewerSyncColor(links.value, viewerIdList.value, viewerId);
  }

  const { propagateCamera } = useCameraPropagation({ viewers, contents, links });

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
    viewerIdList,
    links,
    createViewer: actions.unqueued.createViewer,
    closeViewer: actions.unqueued.closeViewer,
    propagateCamera,
    runExclusive: actions.runExclusive,
  });

  function exportStores(): ViewersSnapshot {
    return {
      viewers: viewers.value,
      links: links.value,
      counter: counter.value,
    };
  }

  return {
    viewers,
    viewerIdList,
    contents,
    links,
    counter,
    ...importState,
    createViewer,
    closeViewer,
    addData,
    removeData,
    unlink,
    syncColorOf,
    toggleSync,
    ...viewersLayout,
    propagateCamera,
    exportStores,
    importStores,
    snapshotVersion,
    migrations,
    closeEveryViewer,
    resetViewers,
    clear,
  };
});

export type { ViewerId, ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
