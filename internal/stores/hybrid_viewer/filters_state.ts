import type {
  ClippingItemId,
  ClippingPlane,
} from "@ogw_front/composables/clipping_planes_widget_entries";
import { DEFAULT_SLICE_AXIS, SLICE_AXES } from "@ogw_front/utils/slice";
import type { Slice, SliceIndex, SliceMaxLayers } from "@ogw_front/composables/clipping_slices";
import { type Thresholds, type ThresholdsSnapshot, createThresholds } from "./filters_thresholds";
import { DEFAULT_PLANE_OPACITY } from "@ogw_front/utils/clipping_planes";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FilterFactor } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { toRaw } from "vue";

// The bounds, default and neutral values of a factor
interface FactorRange {
  min: FilterFactor;
  max: FilterFactor;
  defaultValue: FilterFactor;
  neutralValue: FilterFactor;
}

const SHRINK_RANGE: FactorRange = { min: 0, max: 1, defaultValue: 0.8, neutralValue: 1 };
const EXPLODE_RANGE: FactorRange = { min: 0, max: 1, defaultValue: 0.2, neutralValue: 0 };

// The data a tool acts on: all the data of the viewer, or the selected ones
interface FilterTargets {
  targetAllVisible: boolean;
  selectedDatasetIds: DataId[];
}

interface ClippingFilterState extends FilterTargets {
  // Whether the clipping planes were sent to the viewer, and not removed since
  applied: boolean;
  planes: ClippingPlane[];
  sliceEnabled: boolean;
  slices: Slice[];
  // Whether the slices were sent to the viewer, and not removed since
  slicesApplied: boolean;
}

interface FactorFilterState extends FilterTargets {
  factor: FilterFactor;
  // The factor last sent to the viewer, undefined until the tool is applied
  appliedFactor: FilterFactor | undefined;
}

interface ThresholdFilterState {
  selectedDatasetId: DataId | undefined;
}

// What a project saves of the tools of a viewer
interface FiltersSnapshot {
  clipping: ClippingFilterState;
  shrink: FactorFilterState;
  explode: FactorFilterState;
  threshold: ThresholdFilterState & { thresholds: ThresholdsSnapshot };
  gridScale: boolean;
}

interface HybridViewerFilterState extends Omit<
  Thresholds,
  "exportThresholds" | "importThresholds"
> {
  clippingFilter: ClippingFilterState;
  shrinkFilter: FactorFilterState;
  explodeFilter: FactorFilterState;
  thresholdFilter: ThresholdFilterState;
  gridScale: Ref<boolean>;
  // The highest layer of each axis the slices can show, known once the slices are applied
  sliceMaxIndices: Ref<SliceMaxLayers>;
  newClippingItemId: () => ClippingItemId;
  addSlice: () => void;
  removeSlice: (index: SliceIndex) => void;
  resetSlices: () => void;
  exportFilters: () => FiltersSnapshot;
  importFilters: (snapshot: Partial<FiltersSnapshot> | undefined) => void;
}

function createFactorFilter(range: FactorRange): FactorFilterState {
  return {
    targetAllVisible: true,
    selectedDatasetIds: [],
    factor: range.defaultValue,
    appliedFactor: undefined,
  };
}

// The planes and the slices take their ids from the same counter: an id is unique among both
interface ClippingItemIds {
  newClippingItemId: () => ClippingItemId;
  // The ids of an imported state stay unique among the items added afterwards
  keepAfter: (items: readonly { id: ClippingItemId }[]) => void;
}

function createClippingItemIds(): ClippingItemIds {
  let lastItemId = 0;
  return {
    newClippingItemId(): ClippingItemId {
      lastItemId += 1;
      return lastItemId;
    },
    keepAfter(items): void {
      lastItemId = Math.max(lastItemId, ...items.map((item) => item.id));
    },
  };
}

function createClippingFilter(newClippingItemId: () => ClippingItemId): ClippingFilterState {
  return {
    targetAllVisible: true,
    selectedDatasetIds: [],
    applied: false,
    planes: [
      {
        id: newClippingItemId(),
        origin: undefined,
        normal: [1, 0, 0],
        opacity: DEFAULT_PLANE_OPACITY,
      },
    ],
    sliceEnabled: false,
    slices: [{ id: newClippingItemId(), axis: DEFAULT_SLICE_AXIS, index: 0 }],
    slicesApplied: false,
  };
}

function createSliceActions(
  clippingFilter: ClippingFilterState,
  newClippingItemId: () => ClippingItemId,
): Pick<HybridViewerFilterState, "addSlice" | "removeSlice" | "resetSlices"> {
  return {
    addSlice(): void {
      const lastSlice = clippingFilter.slices.at(-1);
      clippingFilter.slices.push({
        id: newClippingItemId(),
        axis: lastSlice ? SLICE_AXES[lastSlice.axis].next : DEFAULT_SLICE_AXIS,
        index: 0,
      });
    },
    removeSlice(index: SliceIndex): void {
      clippingFilter.slices.splice(index, 1);
    },
    resetSlices(): void {
      clippingFilter.sliceEnabled = false;
      clippingFilter.slices = [{ id: newClippingItemId(), axis: DEFAULT_SLICE_AXIS, index: 0 }];
    },
  };
}

function createHybridViewerFilterState(): HybridViewerFilterState {
  const { newClippingItemId, keepAfter } = createClippingItemIds();
  const clippingFilter = reactive<ClippingFilterState>(createClippingFilter(newClippingItemId));
  const shrinkFilter = reactive<FactorFilterState>(createFactorFilter(SHRINK_RANGE));
  const explodeFilter = reactive<FactorFilterState>(createFactorFilter(EXPLODE_RANGE));
  const thresholdFilter = reactive<ThresholdFilterState>({ selectedDatasetId: undefined });
  const gridScale = ref<boolean>(false);
  const { exportThresholds, importThresholds, ...thresholds } = createThresholds();

  function exportFilters(): FiltersSnapshot {
    return {
      clipping: structuredClone(toRaw(clippingFilter)),
      shrink: structuredClone(toRaw(shrinkFilter)),
      explode: structuredClone(toRaw(explodeFilter)),
      threshold: {
        ...structuredClone(toRaw(thresholdFilter)),
        thresholds: exportThresholds(),
      },
      gridScale: gridScale.value,
    };
  }

  // A snapshot saved before the tools were, or without one of them, leaves the default state of the tool
  function importFilters(snapshot: Partial<FiltersSnapshot> | undefined): void {
    const saved = structuredClone(toRaw(snapshot ?? {}));
    Object.assign(clippingFilter, createClippingFilter(newClippingItemId), saved.clipping);
    Object.assign(shrinkFilter, createFactorFilter(SHRINK_RANGE), saved.shrink);
    Object.assign(explodeFilter, createFactorFilter(EXPLODE_RANGE), saved.explode);
    importThresholds(saved.threshold?.thresholds);
    thresholdFilter.selectedDatasetId = saved.threshold?.selectedDatasetId;
    gridScale.value = saved.gridScale ?? false;
    keepAfter([...clippingFilter.planes, ...clippingFilter.slices]);
  }

  return {
    clippingFilter,
    shrinkFilter,
    explodeFilter,
    thresholdFilter,
    gridScale,
    sliceMaxIndices: ref<SliceMaxLayers>([0, 0, 0]),
    newClippingItemId,
    ...thresholds,
    ...createSliceActions(clippingFilter, newClippingItemId),
    exportFilters,
    importFilters,
  };
}

// One instance per viewer: the tools of a viewer keep their state in the viewer, and the project saves it
function useHybridViewerFilterState(viewerId: ViewerId): HybridViewerFilterState {
  return runInViewerScope(viewerId, "hybridViewerFilterState", createHybridViewerFilterState);
}

export { EXPLODE_RANGE, SHRINK_RANGE, useHybridViewerFilterState };
export type {
  ClippingFilterState,
  FactorFilterState,
  FactorRange,
  FilterTargets,
  FiltersSnapshot,
  HybridViewerFilterState,
  ThresholdFilterState,
};
