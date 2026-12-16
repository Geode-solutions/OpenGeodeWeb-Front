import type { Milliseconds } from "@ogw_front/types/time";
import type { TreeviewState } from "./types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { consola } from "consola";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";
import { watchDebounced } from "@vueuse/core";
import { withModelTreeColors } from "./state";

// A resize or a scroll changes the config on every frame: saved once it settles
const CONFIG_SAVE_DELAY: Milliseconds = 300;

const treeviewConfigTable = treeviewConfigDb();

async function loadConfig(viewerId: ViewerId, state: TreeviewState): Promise<void> {
  try {
    const config = await treeviewConfigTable.get(viewerId);
    if (config?.opened_views) {
      state.opened_views.value = withModelTreeColors(config.opened_views);
    }
    if (config?.panelWidth !== undefined && config.panelWidth !== 0) {
      state.panelWidth.value = config.panelWidth;
    }
    if (config?.additionalPanelWidth !== undefined && config.additionalPanelWidth !== 0) {
      state.additionalPanelWidth.value = config.additionalPanelWidth;
    }
    if (config?.selectionIds) {
      state.selection.value = config.selectionIds;
    }
    if (config?.rowHeights) {
      state.rowHeights.value = config.rowHeights;
    }
  } catch (error) {
    consola.error("Failed to load treeview config:", String(error));
  }
}

// A plain copy of a reactive value, which the database can store
function plainCopy<Value>(value: Value): Value {
  // oxlint-disable-next-line unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape ref; result matches the source type.
  return JSON.parse(JSON.stringify(value)) as Value;
}

// Best-effort persistence: a failure is logged, not thrown.
async function saveConfig(viewerId: ViewerId, state: TreeviewState): Promise<void> {
  try {
    await treeviewConfigTable.put({
      viewer_id: viewerId,
      opened_views: plainCopy(state.opened_views.value),
      panelWidth: state.panelWidth.value,
      additionalPanelWidth: state.additionalPanelWidth.value,
      selectionIds: plainCopy(state.selection.value),
      rowHeights: plainCopy(state.rowHeights.value),
    });
  } catch (error) {
    consola.error("Failed to save treeview config:", String(error));
  }
}

// Loads the saved config of the viewer, then saves it whenever it changes
function useTreeviewConfigPersistence(viewerId: ViewerId, state: TreeviewState): void {
  // oxlint-disable-next-line typescript/no-floating-promises -- loadConfig catches its own errors internally.
  loadConfig(viewerId, state);
  watchDebounced(
    [
      state.opened_views,
      state.panelWidth,
      state.additionalPanelWidth,
      state.selection,
      state.rowHeights,
    ],
    async () => {
      await saveConfig(viewerId, state);
    },
    { deep: true, debounce: CONFIG_SAVE_DELAY },
  );
}

export { useTreeviewConfigPersistence };
