import { type MockInstance, vi } from "vitest";
import { newInstance as vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";
import { newInstance as vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";

import type { Bounds } from "@ogw_internal/stores/hybrid_viewer/look_at";
import type { Vector3 } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { mockAs } from "@ogw_tests/utils";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useViewerStore } from "@ogw_front/stores/viewer";

const DISTANCE = 100;
const VIEW_ANGLE = 30;
const WINDOW_WIDTH = 200;
const WINDOW_HEIGHT = 100;
// A wide window: the vertical half view angle is the smaller one
const WINDOW_SIZE: [number, number] = [WINDOW_WIDTH, WINDOW_HEIGHT];
// What the viewer answers for the bounds of any blocks
const BLOCK_BOUNDS: Bounds = [0, 2, 0, 2, 0, 2];
// Past the end of any camera animation, so it completes in a single frame
const ANIMATION_END = 10_000;

// Mounts a render window around `renderer`
function mountRenderer(renderer: unknown): void {
  const renderWindow = {
    getRenderer: (): unknown => renderer,
    getRenderWindow: (): { render: () => void } => ({
      render: (): void => undefined,
    }),
    getApiSpecificRenderWindow: (): {
      getSize: () => [number, number];
      getReferenceByName: () => undefined;
    } => ({
      getSize: () => WINDOW_SIZE,
      getReferenceByName: (): undefined => undefined,
    }),
  };
  useHybridViewerCore("viewer_1").genericRenderWindow.value = mockAs(renderWindow);
}

// Mounts a real renderer without any actor, as when only the viewer draws something
function mountEmptyScene(): ReturnType<typeof vtkCamera> {
  const renderer = vtkRenderer();
  const camera = vtkCamera();
  renderer.setActiveCamera(camera);
  mountRenderer(renderer);
  return camera;
}

// Mounts a render window whose camera looks at `focalPoint` from `position`, and returns that camera
function mountCamera(
  position: Vector3 = [0, 0, DISTANCE],
  focalPoint: Vector3 = [0, 0, 0],
  viewUp: Vector3 = [0, 1, 0],
): ReturnType<typeof vtkCamera> {
  const camera = vtkCamera({ viewAngle: VIEW_ANGLE });
  // The setters, unlike the initial values, compute the camera distance
  camera.setPosition(...position);
  camera.setFocalPoint(...focalPoint);
  camera.setViewUp(...viewUp);
  const renderer = {
    getActiveCamera: (): typeof camera => camera,
    resetCamera: (_bounds?: number[]): void => undefined,
    resetCameraClippingRange: (): void => undefined,
  };
  mountRenderer(renderer);
  return camera;
}

// Completes the camera animations at once, answers the viewer requests and empties the scene
function setupViewer(): MockInstance {
  vi.stubGlobal("requestAnimationFrame", (animate: FrameRequestCallback): number => {
    animate(performance.now() + ANIMATION_END);
    return 0;
  });
  const scene = useHybridViewerScene("viewer_1");
  scene.zScale.value = 1;
  for (const dataId of Object.keys(scene.hybridDb)) {
    Reflect.deleteProperty(scene.hybridDb, dataId);
  }
  return vi.spyOn(useViewerStore(), "request").mockResolvedValue(mockAs({ bounds: BLOCK_BOUNDS }));
}

export { DISTANCE, VIEW_ANGLE, mountCamera, mountEmptyScene, setupViewer };
