import {
  EXPLODE_RANGE,
  type FactorFilterState,
  type FactorRange,
  type HybridViewerFilterState,
  SHRINK_RANGE,
  useHybridViewerFilterState,
} from "./filters_state";
import { computeSceneBoundsInfo, getPlaneRgbaColor } from "@ogw_front/utils/clipping_planes";
import { released, useHybridViewerCore } from "./core";
import { shownItems, targetedSceneBounds, targetsOf } from "./filters_targets";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FilterFactor } from "@ogw_front/types/ui";
import type { ThresholdAttribute } from "./filters_thresholds";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { areAllGrids } from "@ogw_front/utils/slice";
import { createSlicesApplier } from "./filters_slices";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerFilters } from "./filters";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface HybridViewerFilterTools {
  applyClippingPlanes: () => Promise<void>;
  applySlices: () => Promise<void>;
  applyClippingFilter: () => Promise<void>;
  removeClippingFilter: () => Promise<void>;
  applyShrinkFilter: () => Promise<void>;
  applyExplodeFilter: () => Promise<void>;
  applyThresholdFilter: () => Promise<void>;
  setGridScale: (visibility: boolean) => Promise<void>;
  applyAllFiltersFromState: () => Promise<void>;
}

type SetFactor = (ids: DataId[], factor: FilterFactor) => Promise<void>;

// The tool sends its factor to the targeted data, and the neutral factor to the others
async function applyFactorFilter(
  viewerId: ViewerId,
  filter: FactorFilterState,
  range: FactorRange,
  setFactor: SetFactor,
): Promise<void> {
  filter.appliedFactor = filter.factor;
  const { allIds, targetIds, untargetedIds } = targetsOf(shownItems(viewerId), filter);
  if (allIds.length === 0) {
    return;
  }
  if (targetIds.length > 0) {
    await setFactor(targetIds, filter.factor);
  }
  if (untargetedIds.length > 0) {
    await setFactor(untargetedIds, range.neutralValue);
  }
}

// A tool applied with its neutral factor changes nothing: only the others are applied again
function isFactorActive(filter: Readonly<FactorFilterState>, range: FactorRange): boolean {
  return filter.appliedFactor !== undefined && filter.appliedFactor !== range.neutralValue;
}

function createClippingTools(
  viewerId: ViewerId,
): Pick<
  HybridViewerFilterTools,
  "applyClippingPlanes" | "applySlices" | "applyClippingFilter" | "removeClippingFilter"
> {
  const { setClippingPlanes } = useHybridViewerFilters(viewerId);
  const { clippingFilter } = useHybridViewerFilterState(viewerId);
  const { applySlices, removeSlices } = createSlicesApplier(viewerId);

  // A plane without an origin cuts through the center of the targeted data
  async function applyClippingPlanes(): Promise<void> {
    const items = shownItems(viewerId);
    if (items.length === 0) {
      return;
    }
    clippingFilter.applied = true;
    const { targetIds, untargetedIds } = targetsOf(items, clippingFilter);
    const { center } = computeSceneBoundsInfo(targetedSceneBounds(viewerId, items, clippingFilter));
    const planesData = clippingFilter.planes.map((plane, index) => ({
      origin: (plane.origin ?? center).map(Number),
      normal: plane.normal.map(Number),
      color: getPlaneRgbaColor(index, plane.opacity),
    }));
    const isSliceActive = areAllGrids(items, targetIds) && clippingFilter.sliceEnabled;
    if (targetIds.length > 0) {
      await setClippingPlanes(targetIds, isSliceActive ? [] : planesData);
    }
    if (untargetedIds.length > 0) {
      await setClippingPlanes(untargetedIds, []);
    }
  }

  async function applyClippingFilter(): Promise<void> {
    await applyClippingPlanes();
    await applySlices();
  }

  async function removeClippingFilter(): Promise<void> {
    const { allIds } = targetsOf(shownItems(viewerId), clippingFilter);
    await setClippingPlanes(allIds, []);
    await removeSlices(allIds);
    clippingFilter.applied = false;
  }

  return { applyClippingPlanes, applySlices, applyClippingFilter, removeClippingFilter };
}

function createHybridViewerFilterTools(viewerId: ViewerId): HybridViewerFilterTools {
  const { setShrink, setExplode, setThreshold } = useHybridViewerFilters(viewerId);
  const state = useHybridViewerFilterState(viewerId);
  const clippingTools = createClippingTools(viewerId);

  async function applyShrinkFilter(): Promise<void> {
    await applyFactorFilter(viewerId, state.shrinkFilter, SHRINK_RANGE, setShrink);
  }

  // Each restored viewer has its own camera: following its explosion must not move the linked viewers
  async function restoreExplodeFilter(): Promise<void> {
    await applyFactorFilter(viewerId, state.explodeFilter, EXPLODE_RANGE, async (ids, factor) => {
      await setExplode(ids, factor, false);
    });
  }

  async function applyExplodeFilter(): Promise<void> {
    await applyFactorFilter(viewerId, state.explodeFilter, EXPLODE_RANGE, setExplode);
  }

  async function applyThresholdFilter(): Promise<void> {
    const dataId = state.thresholdFilter.selectedDatasetId;
    if (dataId === undefined) {
      return;
    }
    const attributes = state
      .getThresholds(dataId)
      .map((threshold) => threshold.thresholdAttribute)
      .filter((attribute): attribute is ThresholdAttribute => attribute !== undefined);
    await setThreshold([dataId], attributes);
  }

  async function setGridScale(visibility: boolean): Promise<void> {
    await useViewerStore().request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.grid_scale,
      params: { viewer_id: viewerId, visibility },
    });
    state.gridScale.value = visibility;
    await useHybridViewerCore(viewerId).remoteRender();
  }

  // The tools applied before, with the same logic as the panels: the viewer shows them again
  async function applyAllFiltersFromState(): Promise<void> {
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const renderWindow = genericRenderWindow.value;
    const tools: (() => Promise<void>)[] = [];
    if (state.clippingFilter.applied) {
      tools.push(clippingTools.applyClippingFilter);
    }
    if (isFactorActive(state.shrinkFilter, SHRINK_RANGE)) {
      tools.push(applyShrinkFilter);
    }
    if (isFactorActive(state.explodeFilter, EXPLODE_RANGE)) {
      tools.push(restoreExplodeFilter);
    }
    const selectedId = state.thresholdFilter.selectedDatasetId;
    if (
      selectedId !== undefined &&
      state.getThresholds(selectedId).some((threshold) => threshold.thresholdAttribute)
    ) {
      tools.push(applyThresholdFilter);
    }
    if (state.gridScale.value) {
      tools.push(async () => {
        await setGridScale(true);
      });
    }
    for (const applyTool of tools) {
      if (released(genericRenderWindow, renderWindow)) {
        return;
      }
      // oxlint-disable-next-line no-await-in-loop -- the explosion moves what the next tools apply to
      await applyTool();
    }
  }

  return {
    ...clippingTools,
    applyShrinkFilter,
    applyExplodeFilter,
    applyThresholdFilter,
    setGridScale,
    applyAllFiltersFromState,
  };
}

// One instance per viewer: the slices of a viewer are applied one after the other
function useHybridViewerFilterTools(viewerId: ViewerId): HybridViewerFilterTools {
  return runInViewerScope(viewerId, "hybridViewerFilterTools", () =>
    createHybridViewerFilterTools(viewerId),
  );
}

type HybridViewerFilterSet = ReturnType<typeof useHybridViewerFilters> &
  HybridViewerFilterState &
  HybridViewerFilterTools;

// The requests, the state and the tools of a viewer, as the hybrid viewer store exposes them
function useHybridViewerFilterSet(viewerId: ViewerId): HybridViewerFilterSet {
  return {
    ...useHybridViewerFilters(viewerId),
    ...useHybridViewerFilterState(viewerId),
    ...useHybridViewerFilterTools(viewerId),
  };
}

export { useHybridViewerFilterSet, useHybridViewerFilterTools };
export type { HybridViewerFilterSet, HybridViewerFilterTools };
