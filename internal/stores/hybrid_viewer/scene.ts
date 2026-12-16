import type { ColorRGB, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDb, PartId } from "./vtk_types";
import { type PendingRefines, usePendingRefines } from "./pending_refines";
import { type ViewerSceneGetters, viewerSceneGetters } from "./viewer_scene_getters";
import { type ViewerSceneStyles, viewerSceneStyles } from "./viewer_scene_styles";
import {
  addSceneActor,
  clear,
  refineSceneActor,
  removeItem,
  setComponentsVisibility,
  setVisibility,
} from "./scene_actors";
import { backgroundColor, setBackgroundColor } from "./scene_background";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ZScale } from "@ogw_front/types/geometry";
import { applyZScaling } from "./viewer_z_scaling";
import { cancelRefine } from "./detail";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridDb } from "./hybrid_db";

type HybridViewerScene = ViewerSceneStyles &
  ViewerSceneGetters &
  PendingRefines & {
    hybridDb: HybridDb;
    zScale: Ref<number>;
    addItem: (dataId: DataId) => Promise<void>;
    refineItem: (dataId: DataId) => Promise<void>;
    cancelRefine: (dataId: DataId) => void;
    removeItem: (dataId: DataId) => void;
    setVisibility: (dataId: DataId, visibility: Visibility) => void;
    setComponentsVisibility: (
      modelId: DataId,
      componentIds: readonly PartId[],
      visibility: Visibility,
    ) => void;
    setZScaling: (z_scale: ZScale, propagate?: boolean) => Promise<void>;
    setBackgroundColor: (color: ColorRGB) => Promise<void>;
    backgroundColor: () => ColorRGB | undefined;
    clear: () => void;
  };

function createHybridViewerScene(viewerId: ViewerId): HybridViewerScene {
  const hybridDb = useHybridDb(viewerId);
  const zScale = ref(1);
  const { pendingRefines, trackRefine } = usePendingRefines(viewerId);

  async function addItem(dataId: DataId): Promise<void> {
    await addSceneActor(viewerId, dataId, { zScale });
  }

  // Untracked: the caller counts it with trackRefine, from when it starts waiting for it
  async function refineItem(dataId: DataId): Promise<void> {
    await refineSceneActor(viewerId, dataId, zScale);
  }

  // Stretches the local and the viewer scenes, then the linked viewers, which do not propagate back
  async function setZScaling(z_scale: ZScale, propagate = true): Promise<void> {
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    await applyZScaling(viewerId, z_scale, ratio, propagate);
  }

  return {
    ...viewerSceneStyles(viewerId),
    ...viewerSceneGetters(viewerId),
    hybridDb,
    zScale,
    addItem,
    refineItem,
    cancelRefine: (dataId): void => {
      cancelRefine(viewerId, dataId);
    },
    pendingRefines,
    trackRefine,
    removeItem: (dataId): void => {
      removeItem(viewerId, dataId);
    },
    setVisibility: (dataId, visibility): void => {
      setVisibility(viewerId, dataId, visibility);
    },
    setComponentsVisibility: (modelId, componentIds, visibility): void => {
      setComponentsVisibility(viewerId, modelId, componentIds, visibility);
    },
    setZScaling,
    setBackgroundColor: async (color): Promise<void> => {
      await setBackgroundColor(viewerId, color);
    },
    backgroundColor: () => backgroundColor(viewerId),
    clear: (): void => {
      clear(viewerId);
    },
  };
}

// One instance per viewer, see runInViewerScope
function useHybridViewerScene(viewerId: ViewerId): HybridViewerScene {
  return runInViewerScope(viewerId, "hybridViewerScene", () => createHybridViewerScene(viewerId));
}

export { useHybridViewerScene };
export { createLocalRenderWindow, localBackgroundColor } from "./scene_background";
export type { HybridViewerScene };
