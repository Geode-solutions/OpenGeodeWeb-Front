import type { JsonRpcSchema, ParamsOf, ResponseOf } from "@ogw_shared/utils/types.js";
import { explodeAlongZ, followCenter } from "./explode";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerClippingPlanesParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { SliceAxis } from "@ogw_front/utils/slice";
import { loadScenesStore } from "@ogw_internal/stores/scenes/load_store";
import { useHybridViewerCamera } from "./camera";
import { useHybridViewerScene } from "./scene";
import { useViewerStore } from "@ogw_front/stores/viewer";

interface ThresholdAttribute {
  name: string;
  location: "point" | "cell";
  item: number;
  minimum: number;
  maximum: number;
}
interface Threshold {
  id: number;
  sourceIndex: number | undefined;
  attributeName: AttributeName | undefined;
  item: number;
  minimum: number | undefined;
  maximum: number | undefined;
  thresholdAttribute: ThresholdAttribute | undefined;
}

// The other scenes showing at least one of the data
async function otherScenesShowing(sceneId: SceneId, ids: readonly DataId[]): Promise<SceneId[]> {
  const { contents } = await loadScenesStore();
  return Object.keys(contents).filter(
    (otherId) =>
      otherId !== sceneId && ids.some((dataId) => (contents[otherId] ?? []).includes(dataId)),
  );
}

async function renderScenes(sceneIds: readonly SceneId[]): Promise<void> {
  await Promise.all(
    sceneIds.map(async (otherId) => {
      await useHybridViewerCore(otherId).remoteRender();
    }),
  );
}

// A filter changes the data, which the viewer renders in the calling scene only: the other scenes showing it are
// Rendered here
async function renderOtherScenesShowing(sceneId: SceneId, ids: readonly DataId[]): Promise<void> {
  await renderScenes(await otherScenesShowing(sceneId, ids));
}

async function requestAndRender<Schema extends JsonRpcSchema>(
  sceneId: SceneId,
  schema: Schema,
  params: ParamsOf<Schema> & { ids: DataId[] },
): Promise<ResponseOf<Schema>> {
  const viewerStore = useViewerStore();
  const { remoteRender } = useHybridViewerCore(sceneId);
  const response = await viewerStore.request({
    schema,
    params,
  });
  await remoteRender();
  await renderOtherScenesShowing(sceneId, params.ids);
  return response;
}

// The simplified view shown while the camera moves follows the explosion, and so does the camera
function explodeLightViewables(
  sceneId: SceneId,
  explodedBounds: { id: DataId; bounds: number[] }[],
): void {
  const { genericRenderWindow } = useHybridViewerCore(sceneId);
  const { hybridDb } = useHybridViewerScene(sceneId);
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

function useHybridViewerFilters(sceneId: SceneId): {
  setClippingPlanes: (ids: string[], planes: ViewerClippingPlanesParams["planes"]) => Promise<void>;
  setShrink: (ids: string[], shrink_factor: number) => Promise<void>;
  setExplode: (ids: string[], explode_factor: number) => Promise<void>;
  setSlice: (
    ids: string[],
    slices: { axis: SliceAxis; index: number }[],
  ) => Promise<[number, number, number]>;
  setThreshold: (ids: string[], attributes: ThresholdAttribute[]) => Promise<void>;
  getThresholds: (dataId: DataId) => Threshold[];
  addThreshold: (dataId: DataId) => void;
  removeThreshold: (dataId: DataId, index: number) => void;
  removeThresholds: (dataId: DataId) => void;
} {
  const thresholds = reactive<Record<string, Threshold[]>>({});
  let lastThresholdId = 0;

  async function setClippingPlanes(
    ids: string[],
    planes: ViewerClippingPlanesParams["planes"],
  ): Promise<void> {
    await requestAndRender(sceneId, viewer_schemas.opengeodeweb_viewer.viewer.clipping_planes, {
      scene_id: sceneId,
      ids,
      planes,
    });
  }

  async function setShrink(ids: string[], shrink_factor: number): Promise<void> {
    await requestAndRender(sceneId, viewer_schemas.opengeodeweb_viewer.viewer.shrink, {
      scene_id: sceneId,
      ids,
      shrink_factor,
    });
  }

  async function setExplode(ids: string[], explode_factor: number): Promise<void> {
    const viewerStore = useViewerStore();
    const { exploded_bounds } = await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.explode,
      params: { scene_id: sceneId, ids, explode_factor },
    });
    // The explosion moves the shared data: the simplified view of every scene showing it follows
    const others = await otherScenesShowing(sceneId, ids);
    // A scene whose viewer is not created yet has no simplified view to move
    const followers = others.filter((id) => useHybridViewerCore(id).genericRenderWindow.value);
    await Promise.all(
      [sceneId, ...followers].map(async (id) => {
        explodeLightViewables(id, exploded_bounds);
        await useHybridViewerCamera(id).syncRemoteCameraAsync();
      }),
    );
    await renderScenes(others);
  }

  async function setSlice(
    ids: string[],
    slices: { axis: SliceAxis; index: number }[],
  ): Promise<[number, number, number]> {
    const {
      max_indices: [max_i = 0, max_j = 0, max_k = 0],
    } = await requestAndRender(sceneId, viewer_schemas.opengeodeweb_viewer.viewer.slice, {
      scene_id: sceneId,
      ids,
      slices,
    });
    return [max_i, max_j, max_k];
  }

  async function setThreshold(ids: string[], attributes: ThresholdAttribute[]): Promise<void> {
    await requestAndRender(sceneId, viewer_schemas.opengeodeweb_viewer.viewer.threshold, {
      scene_id: sceneId,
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

  function removeThreshold(dataId: DataId, index: number): void {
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
export type { Threshold, ThresholdAttribute };
