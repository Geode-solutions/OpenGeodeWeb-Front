import type { HybridDb, PartId } from "./vtk_types";
import {
  addSceneActor,
  clearSceneActors,
  refineSceneActor,
  removeSceneActor,
  setSceneActorVisibility,
  setSceneComponentsVisibility,
} from "./scene_actors";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { applyZScaling } from "./scene_z_scaling";
import { cancelRefine } from "./detail";
import { setBackgroundColor } from "./scene_background";
import { useSceneOverlays } from "./scene_overlays";
import { useSceneStyleGetters } from "./scene_style_getters";
import { useSceneStyles } from "./scene_styles";
import { watchEntryStyles } from "./scene_style_watch";

// Shared via createSharedComposable (rather than merged into the parent hybridViewer store) so sibling slices, e.g. camera.ts and ruler.ts, can read hybridDb/setZScaling directly without importing the parent store and creating a cycle. A Pinia store would work too but its $id/$patch/... properties would leak into the composed store's spread and collapse its inferred type.
const useHybridViewerScene = createSharedComposable(() => {
  const hybridDb = reactive<HybridDb>({});
  const zScale = ref(1);
  watchEntryStyles(hybridDb);

  async function addItem(dataId: DataId): Promise<void> {
    await addSceneActor(hybridDb, dataId, { zScale });
  }

  async function refineItem(dataId: DataId): Promise<void> {
    await refineSceneActor(hybridDb, dataId, zScale);
  }

  function removeItem(dataId: DataId): void {
    removeSceneActor(hybridDb, dataId);
  }

  function setVisibility(dataId: DataId, visibility: Visibility): void {
    setSceneActorVisibility(hybridDb, dataId, visibility);
  }

  function setComponentsVisibility(
    modelId: DataId,
    componentIds: readonly PartId[],
    visibility: Visibility,
  ): void {
    setSceneComponentsVisibility(hybridDb, modelId, componentIds, visibility);
  }

  async function setZScaling(z_scale: ZScale): Promise<void> {
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    await applyZScaling(z_scale, ratio);
  }

  function clear(): void {
    clearSceneActors(hybridDb);
  }

  return {
    ...useSceneStyles(hybridDb),
    ...useSceneStyleGetters(hybridDb),
    ...useSceneOverlays(hybridDb),
    hybridDb,
    zScale,
    addItem,
    refineItem,
    cancelRefine,
    removeItem,
    setVisibility,
    setComponentsVisibility,
    setZScaling,
    setBackgroundColor,
    clear,
  };
});

export { useHybridViewerScene };
export { localBackgroundColor } from "./scene_background";
