import type { Slice, SliceMaxLayers } from "@ogw_front/composables/clipping_slices";
import { shownItems, targetsOf } from "./filters_targets";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { areAllGrids } from "@ogw_front/utils/slice";
import { useHybridViewerFilterState } from "./filters_state";
import { useHybridViewerFilters } from "./filters";

interface SlicesApplier {
  applySlices: () => Promise<void>;
  removeSlices: (allIds: DataId[]) => Promise<void>;
}

// Runs the tasks one after the other, whatever the outcome of the previous one
function createSliceQueue(): (task: () => Promise<void>) => Promise<void> {
  let pendingSlices: Promise<void> = Promise.resolve();

  return async (task) => {
    const previous = pendingSlices;
    pendingSlices = (async (): Promise<void> => {
      await Promise.allSettled([previous]);
      await task();
    })();
    await pendingSlices;
  };
}

function slicesPayload(
  slices: readonly Slice[],
  isActive: boolean,
): Pick<Slice, "axis" | "index">[] {
  if (!isActive) {
    return [];
  }
  return slices.map(({ axis, index }) => ({ axis, index }));
}

// The slices applied to the targeted grids of the viewer
function createSlicesApplier(viewerId: ViewerId): SlicesApplier {
  const { setSlice } = useHybridViewerFilters(viewerId);
  const { clippingFilter, sliceMaxIndices } = useHybridViewerFilterState(viewerId);
  const queueSliceTask = createSliceQueue();

  async function sendSlices(): Promise<void> {
    const items = await shownItems(viewerId);
    const { targetIds, untargetedIds } = targetsOf(items, clippingFilter);
    const isAllGrid = areAllGrids(items, targetIds);
    if (!isAllGrid && !clippingFilter.slicesApplied) {
      return;
    }
    const isActive = isAllGrid && clippingFilter.sliceEnabled;
    if (targetIds.length > 0) {
      const maxIndices: SliceMaxLayers = await setSlice(
        targetIds,
        slicesPayload(clippingFilter.slices, isActive),
      );
      if (isAllGrid) {
        sliceMaxIndices.value = maxIndices;
      }
      if (isActive) {
        for (const slice of clippingFilter.slices) {
          slice.index = Math.min(slice.index, maxIndices[slice.axis]);
        }
      }
    }
    if (clippingFilter.slicesApplied && untargetedIds.length > 0) {
      await setSlice(untargetedIds, []);
    }
    clippingFilter.slicesApplied = isActive;
  }

  async function applySlices(): Promise<void> {
    await queueSliceTask(sendSlices);
  }

  async function removeSlices(allIds: DataId[]): Promise<void> {
    await queueSliceTask(async () => {
      if (clippingFilter.slicesApplied) {
        await setSlice(allIds, []);
        clippingFilter.slicesApplied = false;
      }
    });
  }

  return { applySlices, removeSlices };
}

export { createSlicesApplier };
export type { SlicesApplier };
