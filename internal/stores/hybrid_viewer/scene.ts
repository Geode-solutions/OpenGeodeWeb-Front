import {
  addSceneActor,
  clear,
  refineSceneActor,
  removeItem,
  setComponentsVisibility,
  setVisibility,
} from "./scene_actors";
import { backgroundColor, setBackgroundColor } from "./scene_background";
import {
  componentColor,
  componentVisibility,
  edgesColor,
  edgesVisibility,
  lineWidth,
  meshColor,
  opacity,
  pointSize,
  visibility,
} from "./scene_style_getters";
import { pointsColor, pointsOpacity, pointsVisibility } from "./scene_overlay_getters";
import {
  setComponentsColors,
  setEdgesColor,
  setLineWidth,
  setMeshColor,
  setOpacity,
  setPointSize,
} from "./scene_styles";
import {
  setEdgesVisibility,
  setPointsColor,
  setPointsOpacity,
  setPointsVisibility,
} from "./scene_overlays";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { applyZScaling } from "./scene_z_scaling";
import { cancelRefine } from "./detail";
import { useHybridDb } from "./hybrid_db";
import { watchEntryStyles } from "./scene_style_watch";

// Shared via createSharedComposable (rather than merged into the parent hybridViewer store) so sibling slices, e.g. camera.ts and ruler.ts, can read setZScaling directly without importing the parent store and creating a cycle. A Pinia store would work too but its $id/$patch/... properties would leak into the composed store's spread and collapse its inferred type.
const useHybridViewerScene = createSharedComposable(() => {
  const hybridDb = useHybridDb();
  const zScale = ref(1);
  watchEntryStyles();

  async function addItem(dataId: DataId): Promise<void> {
    await addSceneActor(dataId, { zScale });
  }

  async function refineItem(dataId: DataId): Promise<void> {
    await refineSceneActor(dataId, zScale);
  }

  async function setZScaling(z_scale: ZScale): Promise<void> {
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    await applyZScaling(z_scale, ratio);
  }

  return {
    setComponentsColors,
    setMeshColor,
    setOpacity,
    setPointSize,
    setLineWidth,
    setEdgesColor,
    meshColor,
    edgesColor,
    visibility,
    opacity,
    pointSize,
    lineWidth,
    edgesVisibility,
    componentColor,
    componentVisibility,
    pointsVisibility,
    pointsColor,
    pointsOpacity,
    setPointsVisibility,
    setPointsColor,
    setPointsOpacity,
    setEdgesVisibility,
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
    backgroundColor,
    clear,
  };
});

export { useHybridViewerScene };
export { localBackgroundColor } from "./scene_background";
