import {
  type CameraOrientationKey,
  EASE_EXPONENT,
  applyCameraOptions,
  getImageStyle,
  toBounds,
} from "./camera_helpers";
import { animateCamera, computeAnimationDuration, getCameraOptions } from "./camera_animation";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { BlockIds } from "@geode/opengeodeweb-viewer/schema_types";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ZScale } from "@ogw_front/types/geometry";
import { animateCameraOrientation } from "./camera_orientation";
import { loadViewersStore } from "@ogw_internal/stores/viewers/load_store";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerScene } from "./scene";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface HybridViewerCamera {
  camera_options: Record<string, unknown>;
  setCameraOptions: (options: CameraOptions, propagate?: boolean) => Promise<void>;
  syncRemoteCamera: () => void;
  syncRemoteCameraAsync: () => Promise<void>;
  setCamera: (targetCameraOptions: CameraOptions) => void;
  resetCamera: () => void;
  focusCameraOnObject: (dataId: DataId, block_ids?: number[]) => Promise<void>;
  setCameraOrientation: (orientation: string) => void;
}

const CAMERA_OPTION_KEYS = ["focal_point", "view_up", "position", "view_angle"];

// The camera options of a viewer are empty until its viewer has a camera
function isCameraOptions(
  options: Record<string, unknown>,
): options is CameraOptions & Record<string, unknown> {
  return CAMERA_OPTION_KEYS.every((key) => key in options);
}

function createHybridViewerCamera(viewerId: ViewerId): HybridViewerCamera {
  const camera_options = reactive<Record<string, unknown>>({});

  // Moves the local and the viewer cameras, then the cameras of the linked viewers, which do not propagate back
  async function setCameraOptions(options: CameraOptions, propagate = true): Promise<void> {
    const { genericRenderWindow, remoteRender } = useHybridViewerCore(viewerId);
    let sentOptions = options;
    if (genericRenderWindow.value) {
      const renderer = genericRenderWindow.value.getRenderer();
      const camera = renderer.getActiveCamera();
      applyCameraOptions(camera, options);
      renderer.resetCameraClippingRange();
      genericRenderWindow.value.getRenderWindow().render();
      sentOptions = getCameraOptions(camera);
    }
    await useViewerStore().request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
      params: { viewer_id: viewerId, camera_options: sentOptions },
    });
    await remoteRender();
    Object.assign(camera_options, sentOptions);
    if (propagate) {
      const viewersStore = await loadViewersStore();
      await viewersStore.propagateCamera(viewerId);
    }
  }

  async function syncRemoteCameraAsync(): Promise<void> {
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    await setCameraOptions(getCameraOptions(renderer.getActiveCamera()));
  }

  function syncRemoteCamera(): void {
    // Fire-and-forget inside a sync caller: a failure is reported to the user, never ignored
    void (async (): Promise<void> => {
      try {
        await syncRemoteCameraAsync();
      } catch (error) {
        reportError(`camera sync of viewer ${viewerId}`, error);
      }
    })();
  }

  function setCamera(targetCameraOptions: CameraOptions): void {
    const { genericRenderWindow, is_moving } = useHybridViewerCore(viewerId);
    const imageStyle = getImageStyle(viewerId);
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    const camera = renderer.getActiveCamera();
    const startState = getCameraOptions(camera);
    const duration = computeAnimationDuration(startState, targetCameraOptions);
    is_moving.value = true;
    if (imageStyle) {
      imageStyle.opacity = "0";
    }
    animateCamera({
      camera,
      startState,
      targetState: targetCameraOptions,
      duration,
      bumpMultiplier: 0,
      easeExponent: EASE_EXPONENT,
      onUpdate: () => {
        renderer.resetCameraClippingRange();
        const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
        renderWindow.render();
      },
      onEnd: () => {
        applyCameraOptions(camera, targetCameraOptions);
        renderer.resetCameraClippingRange();
        const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
        renderWindow.render();
        is_moving.value = false;
        syncRemoteCamera();
      },
    });
  }

  function resetCamera(): void {
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    renderer.resetCamera();
    const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
    renderWindow.render();
    syncRemoteCamera();
  }

  async function focusCameraOnObject(dataId: DataId, block_ids: BlockIds = []): Promise<void> {
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const { hybridDb } = useHybridViewerScene(viewerId);
    if (!hybridDb[dataId]) {
      return;
    }
    const viewerStore = useViewerStore();
    let bounds: [number, number, number, number, number, number] =
      hybridDb[dataId].actor.getBounds();
    if (block_ids.length > 0) {
      const response = await viewerStore.request({
        schema: viewer_schemas.opengeodeweb_viewer.model.get_blocks_bounds,
        params: {
          id: dataId,
          block_ids,
        },
      });
      bounds = toBounds(response.bounds);
    }
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    const camera = renderer.getActiveCamera();
    const startOptions = getCameraOptions(camera);
    renderer.resetCamera(bounds);
    const targetOptions = getCameraOptions(camera);
    applyCameraOptions(camera, startOptions);
    setCamera(targetOptions);
  }

  function setCameraOrientation(orientation: CameraOrientationKey): void {
    animateCameraOrientation(viewerId, orientation, syncRemoteCamera);
  }

  return {
    camera_options,
    setCameraOptions,
    syncRemoteCamera,
    syncRemoteCameraAsync,
    setCamera,
    resetCamera,
    focusCameraOnObject,
    setCameraOrientation,
  };
}

// One instance per viewer (runInViewerScope, rather than merged into the parent hybridViewer store) so sibling slices, e.g. viewport.ts and ruler.ts, can read camera_options/setCamera/syncRemoteCamera directly without importing the parent store and creating a cycle. A Pinia store would work too but its $id/$patch/... properties would leak into the composed store's spread and collapse its inferred type.
function useHybridViewerCamera(viewerId: ViewerId): HybridViewerCamera {
  return runInViewerScope(viewerId, "hybridViewerCamera", () => createHybridViewerCamera(viewerId));
}

interface CameraSnapshot {
  zScale?: ZScale;
  camera_options?: CameraOptions;
}

// Each viewer restores its own z-scaling: the linked viewers have theirs in the snapshot
async function applySnapshot(
  viewerId: ViewerId,
  snapshot: CameraSnapshot | undefined,
): Promise<void> {
  if (!snapshot) {
    return;
  }
  if (typeof snapshot.zScale === "number") {
    await useHybridViewerScene(viewerId).setZScaling(snapshot.zScale, false);
  }
  if (snapshot.camera_options) {
    useHybridViewerCamera(viewerId).setCamera(snapshot.camera_options);
  }
}
export {
  ALIGNMENT_THRESHOLD,
  BUMP_MULTIPLIER,
  EASE_EXPONENT,
  ORIENTATIONS,
  applyCameraOptions,
  centerCameraOnPosition,
} from "./camera_helpers";
export { applySnapshot, isCameraOptions, useHybridViewerCamera };
export type { CameraSnapshot, HybridViewerCamera };
