import type { JsonRpcSchema, ParamsOf, ResponseOf } from "@ogw_shared/utils/types.js";
import type { SliceLayer, SliceMaxLayers } from "@ogw_front/composables/clipping_slices";
import { released, requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerClippingPlanesParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { Bounds } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FilterFactor } from "@ogw_front/types/ui";
import type { SliceAxis } from "@ogw_front/utils/slice";
import type { ThresholdAttribute } from "./filters_thresholds";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { followCenter } from "./explode";
import { setEntryExplodedBounds } from "./parts";
import { useHybridDb } from "./hybrid_db";
import { useHybridViewerCamera } from "./camera";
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
  const hybridDb = useHybridDb(viewerId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  const boundsBefore = renderer.computeVisiblePropBounds();
  for (const { id, bounds } of explodedBounds) {
    const entry = hybridDb[id];
    if (entry) {
      setEntryExplodedBounds(entry, bounds);
    }
  }
  const camera = renderer.getActiveCamera();
  followCenter(camera, boundsBefore, renderer.computeVisiblePropBounds());
  renderer.resetCameraClippingRange();
}
function useHybridViewerFilters(viewerId: ViewerId): {
  setClippingPlanes: (ids: DataId[], planes: ViewerClippingPlanesParams["planes"]) => Promise<void>;
  setShrink: (ids: DataId[], shrink_factor: FilterFactor) => Promise<void>;
  setExplode: (ids: DataId[], explode_factor: FilterFactor, propagate?: boolean) => Promise<void>;
  setSlice: (
    ids: DataId[],
    slices: { axis: SliceAxis; index: SliceLayer }[],
  ) => Promise<SliceMaxLayers>;
  setThreshold: (ids: DataId[], attributes: ThresholdAttribute[]) => Promise<void>;
} {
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

  // The camera follows the explosion, and the linked viewers follow the camera unless propagate is false
  async function setExplode(
    ids: DataId[],
    explode_factor: FilterFactor,
    propagate = true,
  ): Promise<void> {
    const viewerStore = useViewerStore();
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const renderWindow = genericRenderWindow.value;
    const { exploded_bounds } = await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.explode,
      params: { viewer_id: viewerId, ids, explode_factor },
    });
    if (released(genericRenderWindow, renderWindow)) {
      return;
    }
    explodeLightViewables(viewerId, exploded_bounds);
    await useHybridViewerCamera(viewerId).syncRemoteCameraAsync(propagate);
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

  return {
    setClippingPlanes,
    setShrink,
    setExplode,
    setSlice,
    setThreshold,
  };
}
export { useHybridViewerFilters };
export type {
  Threshold,
  ThresholdAttribute,
  ThresholdId,
  ThresholdIndex,
} from "./filters_thresholds";
