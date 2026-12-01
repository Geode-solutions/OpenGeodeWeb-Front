import {
  addSceneActor,
  clearSceneActors,
  removeSceneActor,
  setSceneActorVisibility,
} from "./scene_actors";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { HybridDb } from "./vtk_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { ViewerSetBackgroundColorParams } from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { applyZScaling } from "./scene_z_scaling";
import { runInSceneScope } from "@ogw_internal/stores/scenes/scene_scope";
import { setBackgroundColor } from "./scene_background";

interface HybridViewerScene {
  hybridDb: HybridDb;
  zScale: Ref<number>;
  addItem: (dataId: DataId) => Promise<void>;
  removeItem: (dataId: DataId) => void;
  setVisibility: (dataId: DataId, visibility: Visibility) => void;
  setZScaling: (z_scale: ZScale, propagate?: boolean) => Promise<void>;
  setBackgroundColor: (color: ViewerSetBackgroundColorParams["color"]) => Promise<void>;
  clear: () => void;
}

function createHybridViewerScene(sceneId: SceneId): HybridViewerScene {
  const hybridDb = reactive<HybridDb>({});
  const zScale = ref(1);

  async function addItem(dataId: DataId): Promise<void> {
    await addSceneActor(sceneId, hybridDb, dataId, zScale.value);
  }

  function removeItem(dataId: DataId): void {
    removeSceneActor(sceneId, hybridDb, dataId);
  }

  function setVisibility(dataId: DataId, visibility: Visibility): void {
    setSceneActorVisibility(sceneId, hybridDb, dataId, visibility);
  }

  // Stretches the local and the viewer scenes, then the linked scenes, which do not propagate back
  async function setZScaling(z_scale: ZScale, propagate = true): Promise<void> {
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    await applyZScaling(sceneId, z_scale, ratio, propagate);
  }

  function clear(): void {
    clearSceneActors(sceneId, hybridDb);
  }

  return {
    hybridDb,
    zScale,
    addItem,
    removeItem,
    setVisibility,
    setZScaling,
    setBackgroundColor: async (color): Promise<void> => {
      await setBackgroundColor(sceneId, color);
    },
    clear,
  };
}

// One instance per scene (runInSceneScope, rather than merged into the parent hybridViewer store) so sibling slices, e.g. camera.ts and ruler.ts, can read hybridDb/setZScaling directly without importing the parent store and creating a cycle. A Pinia store would work too but its $id/$patch/... properties would leak into the composed store's spread and collapse its inferred type.
function useHybridViewerScene(sceneId: SceneId): HybridViewerScene {
  return runInSceneScope(sceneId, "hybridViewerScene", () => createHybridViewerScene(sceneId));
}

export { useHybridViewerScene };
export { createLocalRenderWindow, localBackgroundColor } from "./scene_background";
export type { HybridViewerScene };
