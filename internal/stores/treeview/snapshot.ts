import type {
  OpenedView,
  TreeviewConfigRecord,
} from "@ogw_internal/database/tables/treeview_config";
import { PANEL_WIDTH, defaultOpenedViews, withModelTreeColors } from "./state";
import type { ReadonlyTreeviewSnapshot, TreeviewState } from "./types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { forgetLastImport } from "./last_import";

function snapshotSelectionIds(snapshot: ReadonlyTreeviewSnapshot | undefined): DataId[] {
  if (snapshot?.selectionIds) {
    return [...snapshot.selectionIds];
  }
  return (snapshot?.selection ?? []).map((selectionItem: DataId | { id: DataId }) =>
    typeof selectionItem === "string" ? selectionItem : selectionItem.id,
  );
}

function snapshotOpenedViews(snapshot: ReadonlyTreeviewSnapshot | undefined): OpenedView[] {
  if (!snapshot?.opened_views) {
    return defaultOpenedViews();
  }
  // Copies: the snapshot keeps its views as they were saved
  return withModelTreeColors(
    snapshot.opened_views.map((view) => ({ ...view, opened: [...view.opened] })),
  );
}

// The saved selection among the loaded data, or every loaded data when none was saved
function selectionAfterImport(state: TreeviewState): DataId[] {
  const pending = state.pendingSelectionIds.value;
  return state.items.value
    .flatMap((group) => group.children)
    .map((child) => child.id)
    .filter((dataId) => pending.length === 0 || pending.includes(dataId));
}

// The treeview as saved in a project, and restored from it
function useTreeviewSnapshot(state: TreeviewState): {
  importStores: (snapshot: ReadonlyTreeviewSnapshot | undefined) => void;
  exportStores: () => Omit<TreeviewConfigRecord, "id">;
  finalizeImportSelection: () => void;
  clear: () => void;
} {
  function importStores(snapshot: ReadonlyTreeviewSnapshot | undefined): void {
    state.opened_views.value = snapshotOpenedViews(snapshot);
    state.panelWidth.value = snapshot?.panelWidth ?? PANEL_WIDTH;
    state.additionalPanelWidth.value = snapshot?.additionalPanelWidth ?? PANEL_WIDTH;
    state.rowHeights.value = [...(snapshot?.rowHeights ?? [])];
    state.pendingSelectionIds.value = snapshotSelectionIds(snapshot);
  }

  function exportStores(): Omit<TreeviewConfigRecord, "id"> {
    return {
      opened_views: state.opened_views.value,
      panelWidth: state.panelWidth.value,
      additionalPanelWidth: state.additionalPanelWidth.value,
      selectionIds: state.selection.value,
      rowHeights: state.rowHeights.value,
    };
  }

  function finalizeImportSelection(): void {
    state.selection.value = selectionAfterImport(state);
    state.pendingSelectionIds.value = [];
  }

  function clear(): void {
    state.items.value = [];
    state.selection.value = [];
    state.activeItems.value = [];
    state.pendingSelectionIds.value = [];
    state.pendingImports.value = [];
    forgetLastImport(state);
    state.opened_views.value = defaultOpenedViews();
  }

  return { importStores, exportStores, finalizeImportSelection, clear };
}

export { useTreeviewSnapshot };
