import {
  addSceneActor,
  clearSceneActors,
  removeSceneActor,
  setSceneActorVisibility,
} from "./scene_actors";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { HybridDb } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerSetBackgroundColorParams } from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { applyZScaling } from "./viewer_z_scaling";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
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

function createHybridViewerScene(viewerId: ViewerId): HybridViewerScene {
  const hybridDb = reactive<HybridDb>({});
  const zScale = ref(1);

  async function addItem(dataId: DataId): Promise<void> {
    await addSceneActor(viewerId, hybridDb, dataId, zScale.value);
  }

  function removeItem(dataId: DataId): void {
    removeSceneActor(viewerId, hybridDb, dataId);
  }

  function setVisibility(dataId: DataId, visibility: Visibility): void {
    setSceneActorVisibility(viewerId, hybridDb, dataId, visibility);
  }

  // Stretches the local and the viewer scenes, then the linked viewers, which do not propagate back
  async function setZScaling(z_scale: ZScale, propagate = true): Promise<void> {
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    await applyZScaling(viewerId, z_scale, ratio, propagate);
  }

  function clear(): void {
    clearSceneActors(viewerId, hybridDb);
  }

  return {
    hybridDb,
    zScale,
    addItem,
    removeItem,
    setVisibility,
    setZScaling,
    setBackgroundColor: async (color): Promise<void> => {
      await setBackgroundColor(viewerId, color);
    },
    clear,
  };
}

// One instance per viewer, see runInViewerScope
function useHybridViewerScene(viewerId: ViewerId): HybridViewerScene {
  return runInViewerScope(viewerId, "hybridViewerScene", () => createHybridViewerScene(viewerId));
}

export { useHybridViewerScene };
export { createLocalRenderWindow, localBackgroundColor } from "./scene_background";
export type { HybridViewerScene };
