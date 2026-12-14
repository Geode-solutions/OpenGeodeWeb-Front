import type { SnapshotVersion } from "@ogw_front/utils/project_file/types";
import { defineStore } from "pinia";
import { treeviewMigrations } from "@ogw_internal/stores/treeview/migrations";
import { useTreeviewCollapse } from "@ogw_internal/stores/treeview/collapse";
import { useTreeviewConfigPersistence } from "@ogw_internal/stores/treeview/config";
import { useTreeviewItemUpdates } from "@ogw_internal/stores/treeview/item_updates";
import { useTreeviewItems } from "@ogw_internal/stores/treeview/items";
import { useTreeviewModelViews } from "@ogw_internal/stores/treeview/model_views";
import { useTreeviewPendingImports } from "@ogw_internal/stores/treeview/pending_imports";
import { useTreeviewSnapshot } from "@ogw_internal/stores/treeview/snapshot";
import { useTreeviewState } from "@ogw_internal/stores/treeview/state";
import { useTreeviewViewSettings } from "@ogw_internal/stores/treeview/view_settings";
import { useTreeviewViews } from "@ogw_internal/stores/treeview/views";

export const useTreeviewStore = defineStore("treeview", () => {
  const snapshotVersion: SnapshotVersion = 1;
  const state = useTreeviewState();
  useTreeviewConfigPersistence(state);
  return {
    ...state,
    ...useTreeviewItems(state),
    ...useTreeviewItemUpdates(state),
    ...useTreeviewPendingImports(state),
    ...useTreeviewViews(state),
    ...useTreeviewViewSettings(state),
    ...useTreeviewCollapse(state),
    ...useTreeviewModelViews(state),
    ...useTreeviewSnapshot(state),
    snapshotVersion,
    migrations: treeviewMigrations,
  };
});

export type { TreeviewSnapshot } from "@ogw_internal/stores/treeview/types";
