import { refreshEntryStyles } from "./entry_styles";
import { useHybridDb } from "./hybrid_db";
import { useHybridViewerCore } from "./core";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// Every change of the stored styles (colors, attribute colorings, project load...) restyles the light entries,
// Batched per tick, then renders once
function watchEntryStyles(): void {
  const hybridDb = useHybridDb();
  const { styles, componentStyles, modelComponentTypeStyles } = useRemoteDataStyleState();
  const { genericRenderWindow } = useHybridViewerCore();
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
      if (dataIds.length > 0 && genericRenderWindow.value) {
        genericRenderWindow.value.getRenderWindow().render();
      }
    },
    { deep: true, flush: "post" },
  );
}

export { watchEntryStyles };
