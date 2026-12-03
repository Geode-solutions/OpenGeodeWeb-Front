import type { HybridDb } from "./vtk_types";
import { refreshEntryStyles } from "./entry_styles";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useHybridViewerCore } from "./core";

// Every change of the stored styles (colors, attribute colorings, project load...) restyles the light entries,
// Batched per tick, then renders once
function watchEntryStyles(hybridDb: HybridDb): void {
  const { styles, componentStyles, modelComponentTypeStyles } = useDataStyleState();
  watch(
    [styles, componentStyles, modelComponentTypeStyles],
    () => {
      const dataIds = Object.keys(hybridDb);
      for (const dataId of dataIds) {
        const entry = hybridDb[dataId];
        if (entry) {
          refreshEntryStyles(entry, dataId);
        }
      }
      const { genericRenderWindow } = useHybridViewerCore();
      if (dataIds.length > 0 && genericRenderWindow.value) {
        genericRenderWindow.value.getRenderWindow().render();
      }
    },
    { deep: true, flush: "post" },
  );
}

export { watchEntryStyles };
