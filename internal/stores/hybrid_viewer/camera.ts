import {
  type CameraOrientationKey,
  EASE_EXPONENT,
  applyCameraOptions,
  getImageStyle,
} from "./camera_helpers";
import { type LookAtOptions, flipCameraView, lookAtTarget, objectBounds } from "./camera_look_at";
import { animateCamera, computeAnimationDuration, getCameraOptions } from "./camera_animation";
import { animateCameraOrientation, frameScene, mapBoundsToFrame } from "./camera_orientation";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { CameraOptions } from "./vtk_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ZScale } from "@ogw_front/types/geometry";
import { propagateToLinked } from "@ogw_internal/stores/viewers/viewers_port";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useHybridViewerScene } from "./scene";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface HybridViewerCamera {
  camera_options: Record<string, unknown>;
  setCameraOptions: (options: CameraOptions, propagate?: boolean) => Promise<void>;
  syncRemoteCamera: () => void;
  syncRemoteCameraAsync: (propagate?: boolean) => Promise<void>;
  remoteCameraSynced: () => Promise<void>;
  setCamera: (targetCameraOptions: CameraOptions) => void;
  resetCamera: () => void;
  focusCameraOnObject: (dataId: DataId, block_ids?: number[]) => Promise<void>;
  setCameraOrientation: (orientation: string) => void;
  lookAt: (options: LookAtOptions) => Promise<void>;
  flipView: () => void;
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
      renderer.resetCameraClippingRange(mapBoundsToFrame(viewerId));
      genericRenderWindow.value.getRenderWindow().render();
      sentOptions = getCameraOptions(camera);
    }
    // Before the awaits: the camera may move again meanwhile, and the options follow it
    Object.assign(camera_options, sentOptions);
    await useViewerStore().request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
      params: { viewer_id: viewerId, camera_options: sentOptions },
    });
    await remoteRender();
    if (propagate) {
      await propagateToLinked(viewerId);
    }
  }

  async function syncRemoteCameraAsync(propagate = true): Promise<void> {
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    await setCameraOptions(getCameraOptions(renderer.getActiveCamera()), propagate);
  }

  let remoteSync: Promise<void> = Promise.resolve();

  // Once the last camera sync reached the viewer and the linked viewers; a failed sync rejects
  async function remoteCameraSynced(): Promise<void> {
    await remoteSync;
  }

  function syncRemoteCamera(): void {
    const sync = syncRemoteCameraAsync();
    remoteSync = sync;
    // Fire-and-forget inside a sync caller: a failure is reported to the user, never ignored
    void (async (): Promise<void> => {
      try {
        await sync;
      } catch (error) {
        reportError(`camera sync of ${viewerId}`, error);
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
    frameScene(viewerId, renderer);
    const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
    renderWindow.render();
    syncRemoteCamera();
  }

  async function focusCameraOnObject(dataId: DataId, block_ids: number[] = []): Promise<void> {
    const bounds = await objectBounds(viewerId, dataId, block_ids);
    if (!bounds) {
      return;
    }
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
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

  async function lookAt(options: LookAtOptions): Promise<void> {
    await lookAtTarget(viewerId, options, setCamera);
  }

  // A flip during an animation would start from a camera on its way
  function flipView(): void {
    if (useHybridViewerCore(viewerId).is_moving.value) {
      return;
    }
    flipCameraView(viewerId, setCamera);
  }

  return {
    camera_options,
    setCameraOptions,
    syncRemoteCamera,
    syncRemoteCameraAsync,
    remoteCameraSynced,
    setCamera,
    resetCamera,
    focusCameraOnObject,
    setCameraOrientation,
    lookAt,
    flipView,
  };
}

// One instance per viewer, see runInViewerScope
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
