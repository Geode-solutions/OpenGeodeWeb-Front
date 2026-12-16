import type { TreeviewState } from "@ogw_internal/stores/treeview/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { defineViewerStore } from "@ogw_internal/stores/viewers/viewer_scope";
import { migrations } from "@ogw_internal/stores/treeview/migrations";
import { useTreeviewCollapse } from "@ogw_internal/stores/treeview/collapse";
import { useTreeviewConfigPersistence } from "@ogw_internal/stores/treeview/config";
import { useTreeviewItemUpdates } from "@ogw_internal/stores/treeview/item_updates";
import { useTreeviewItems } from "@ogw_internal/stores/treeview/items";
import { useTreeviewModelViews } from "@ogw_internal/stores/treeview/model_views";
import { useTreeviewSnapshot } from "@ogw_internal/stores/treeview/snapshot";
import { useTreeviewState } from "@ogw_internal/stores/treeview/state";
import { useTreeviewViewSettings } from "@ogw_internal/stores/treeview/view_settings";
import { useTreeviewViews } from "@ogw_internal/stores/treeview/views";

type TreeviewStoreSetup = TreeviewState &
  ReturnType<typeof useTreeviewItems> &
  ReturnType<typeof useTreeviewItemUpdates> &
  ReturnType<typeof useTreeviewViews> &
  ReturnType<typeof useTreeviewViewSettings> &
  ReturnType<typeof useTreeviewCollapse> &
  ReturnType<typeof useTreeviewModelViews> &
  ReturnType<typeof useTreeviewSnapshot>;

// The pending imports are not specific to a viewer: the viewers store lists them, see import_state
function setupTreeviewStore(viewerId: ViewerId): TreeviewStoreSetup {
  const state = useTreeviewState();
  useTreeviewConfigPersistence(viewerId, state);
  return {
    ...state,
    ...useTreeviewItems(state),
    ...useTreeviewItemUpdates(state),
    ...useTreeviewViews(state),
    ...useTreeviewViewSettings(state),
    ...useTreeviewCollapse(state),
    ...useTreeviewModelViews(state),
    ...useTreeviewSnapshot(state),
  };
}

// Each viewer has its own tree view: its items, opened views and selection
const { use: useTreeviewStore } = defineViewerStore("treeview", setupTreeviewStore, {
  snapshotVersion: 1,
  migrations,
});

export { useTreeviewStore };
export type { TreeviewSnapshot } from "@ogw_internal/stores/treeview/types";
