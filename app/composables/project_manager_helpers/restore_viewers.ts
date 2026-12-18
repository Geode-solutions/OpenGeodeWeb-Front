import type { ProjectSnapshot } from "@ogw_front/composables/project_manager_helpers/types";
import type { StoreId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_front/stores/viewers";
import type { ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

type ViewersProject = ProjectSnapshot & { viewers: ViewersSnapshot };

function viewerIds(project: ViewersProject): ViewerId[] {
  return project.viewers.viewers.map((viewer) => viewer.id);
}

// The ids the stores of the viewers are saved under
function viewerStoreIds(project: ViewersProject): StoreId[] {
  return viewerIds(project).flatMap((viewerId) => [
    `treeview-${viewerId}`,
    `hybridViewer-${viewerId}`,
    `dataStyle-${viewerId}`,
  ]);
}

// Before the data are added: the trees keep the saved selection aside until finalizeTreeviews
function restoreTreeviews(project: ViewersProject): void {
  for (const viewerId of viewerIds(project)) {
    useTreeviewStore(viewerId).importStores(project[`treeview-${viewerId}`]);
  }
}

function finalizeTreeviews(project: ViewersProject): void {
  for (const viewerId of viewerIds(project)) {
    useTreeviewStore(viewerId).finalizeImportSelection();
  }
}

async function initHybridViewers(project: ViewersProject): Promise<void> {
  await Promise.all(
    viewerIds(project).map(async (viewerId) => {
      await useHybridViewerStore(viewerId).initHybridViewer();
    }),
  );
}

// The tools are applied last: they act on the styled data
async function restoreViewerView(project: ViewersProject, viewerId: ViewerId): Promise<void> {
  const dataStyleStore = useDataStyleStore(viewerId);
  const hybridViewerStore = useHybridViewerStore(viewerId);
  await hybridViewerStore.importStores(project[`hybridViewer-${viewerId}`]);
  const dataStyle = project[`dataStyle-${viewerId}`];
  if (dataStyle !== undefined) {
    await dataStyleStore.importStores(dataStyle);
  }
  await dataStyleStore.applyAllStylesFromState();
  await hybridViewerStore.applyAllFiltersFromState();
}

async function restoreViewerViews(project: ViewersProject): Promise<void> {
  await Promise.all(
    viewerIds(project).map(async (viewerId) => {
      await restoreViewerView(project, viewerId);
    }),
  );
}

export {
  finalizeTreeviews,
  initHybridViewers,
  restoreTreeviews,
  restoreViewerViews,
  viewerStoreIds,
};
export type { ViewersProject };
