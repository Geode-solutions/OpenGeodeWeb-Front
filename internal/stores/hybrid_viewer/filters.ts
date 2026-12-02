import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { FilterFactor, Index } from "@ogw_front/types/ui";
import type { JsonRpcSchema, ParamsOf, ResponseOf } from "@ogw_shared/utils/types.js";
import type { SliceLayer, SliceMaxLayers } from "@ogw_front/composables/clipping_slices";
import { explodeAlongZ, followCenter } from "./explode";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerClippingPlanesParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { Bounds } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { SliceAxis } from "@ogw_front/utils/slice";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerScene } from "./scene";
import { useViewerStore } from "@ogw_front/stores/viewer";

async function requestAndRender<Schema extends JsonRpcSchema>(
  viewerId: ViewerId,
  schema: Schema,
  params: ParamsOf<Schema> & { ids: DataId[] },
): Promise<ResponseOf<Schema>> {
  const viewerStore = useViewerStore();
  const { remoteRender } = useHybridViewerCore(viewerId);
  const response = await viewerStore.request({
    schema,
    params,
  });
  await remoteRender();
  return response;
}

// The simplified view shown while the camera moves follows the explosion, and so does the camera
function explodeLightViewables(
  viewerId: ViewerId,
  explodedBounds: { id: DataId; bounds: Bounds }[],
): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const { hybridDb } = useHybridViewerScene(viewerId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  const boundsBefore = renderer.computeVisiblePropBounds();
  for (const { id, bounds } of explodedBounds) {
    const entry = hybridDb[id];
    if (entry) {
      const points = entry.polydata.getPoints();
      explodeAlongZ(entry.compactPoints, points.getData(), bounds);
      points.modified();
      entry.polydata.modified();
    }
  }
  const camera = renderer.getActiveCamera();
  followCenter(camera, boundsBefore, renderer.computeVisiblePropBounds());
  renderer.resetCameraClippingRange();
}
// A threshold of a data, by the id the filters store gives it
type ThresholdId = number;

// The position of a threshold in the list of thresholds of its data
type ThresholdIndex = number;

interface ThresholdAttribute {
  name: AttributeName;
  location: "point" | "cell";
  item: AttributeItem;
  minimum: AttributeRangeMinimum;
  maximum: AttributeRangeMaximum;
}
interface Threshold {
  id: ThresholdId;
  sourceIndex: Index | undefined;
  attributeName: AttributeName | undefined;
  item: AttributeItem;
  minimum: AttributeRangeMinimum | undefined;
  maximum: AttributeRangeMaximum | undefined;
  thresholdAttribute: ThresholdAttribute | undefined;
}

function useHybridViewerFilters(viewerId: ViewerId): {
  setClippingPlanes: (ids: DataId[], planes: ViewerClippingPlanesParams["planes"]) => Promise<void>;
  setShrink: (ids: DataId[], shrink_factor: FilterFactor) => Promise<void>;
  setExplode: (ids: DataId[], explode_factor: FilterFactor) => Promise<void>;
  setSlice: (
    ids: DataId[],
    slices: { axis: SliceAxis; index: SliceLayer }[],
  ) => Promise<SliceMaxLayers>;
  setThreshold: (ids: DataId[], attributes: ThresholdAttribute[]) => Promise<void>;
  getThresholds: (dataId: DataId) => Threshold[];
  addThreshold: (dataId: DataId) => void;
  removeThreshold: (dataId: DataId, index: ThresholdIndex) => void;
  removeThresholds: (dataId: DataId) => void;
} {
  const thresholds = reactive<Record<DataId, Threshold[]>>({});
  let lastThresholdId = 0;

  async function setClippingPlanes(
    ids: DataId[],
    planes: ViewerClippingPlanesParams["planes"],
  ): Promise<void> {
    await requestAndRender(viewerId, viewer_schemas.opengeodeweb_viewer.viewer.clipping_planes, {
      viewer_id: viewerId,
      ids,
      planes,
    });
  }

  async function setShrink(ids: DataId[], shrink_factor: FilterFactor): Promise<void> {
    await requestAndRender(viewerId, viewer_schemas.opengeodeweb_viewer.viewer.shrink, {
      viewer_id: viewerId,
      ids,
      shrink_factor,
    });
  }

  async function setExplode(ids: DataId[], explode_factor: FilterFactor): Promise<void> {
    const viewerStore = useViewerStore();
    const { exploded_bounds } = await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.explode,
      params: { viewer_id: viewerId, ids, explode_factor },
    });
    explodeLightViewables(viewerId, exploded_bounds);
    await useHybridViewerCamera(viewerId).syncRemoteCameraAsync();
  }

  async function setSlice(
    ids: DataId[],
    slices: { axis: SliceAxis; index: SliceLayer }[],
  ): Promise<SliceMaxLayers> {
    const {
      max_indices: [max_i = 0, max_j = 0, max_k = 0],
    } = await requestAndRender(viewerId, viewer_schemas.opengeodeweb_viewer.viewer.slice, {
      viewer_id: viewerId,
      ids,
      slices,
    });
    return [max_i, max_j, max_k];
  }

  async function setThreshold(ids: DataId[], attributes: ThresholdAttribute[]): Promise<void> {
    await requestAndRender(viewerId, viewer_schemas.opengeodeweb_viewer.viewer.threshold, {
      viewer_id: viewerId,
      ids,
      attributes,
    });
  }

  function getThresholds(dataId: DataId): Threshold[] {
    return thresholds[dataId] ?? [];
  }

  function addThreshold(dataId: DataId): void {
    lastThresholdId += 1;
    thresholds[dataId] ??= [];
    thresholds[dataId].push({
      id: lastThresholdId,
      sourceIndex: undefined,
      attributeName: undefined,
      item: 0,
      minimum: undefined,
      maximum: undefined,
      thresholdAttribute: undefined,
    });
  }

  function removeThreshold(dataId: DataId, index: ThresholdIndex): void {
    thresholds[dataId]?.splice(index, 1);
  }

  function removeThresholds(dataId: DataId): void {
    thresholds[dataId] = [];
  }

  return {
    setClippingPlanes,
    setShrink,
    setExplode,
    setSlice,
    setThreshold,
    getThresholds,
    addThreshold,
    removeThreshold,
    removeThresholds,
  };
}
export { useHybridViewerFilters };
export type { Threshold, ThresholdAttribute, ThresholdId, ThresholdIndex };
