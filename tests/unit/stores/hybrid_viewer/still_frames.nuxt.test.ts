// Third party imports
import { describe, expect, test } from "vitest";
import { newInstance as vtkRenderWindowInteractor } from "@kitware/vtk.js/Rendering/Core/RenderWindowInteractor";
import { newInstance as vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";

// Local imports
import { skipStillFrames } from "@ogw_internal/stores/hybrid_viewer/still_frames";

const ROTATION_DEGREES = 10;
const NEAR_PLANE = 0.5;
const FAR_PLANE = 500;
const NO_ARGUMENTS = {};

// The frames of a camera interaction, fired as vtk.js' frame loop does: animationEvent before each draw, a
// RenderEvent after it
describe("still frames of a camera interaction", () => {
  test("a frame draws only when the camera moved since the last drawn frame", () => {
    const interactor = vtkRenderWindowInteractor({ enabled: true });
    const renderer = vtkRenderer();
    interactor.setCurrentRenderer(renderer);
    skipStillFrames(interactor, renderer);

    interactor.startAnimationEvent(NO_ARGUMENTS);
    interactor.animationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(true);

    interactor.invokeRenderEvent();

    interactor.animationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(false);

    interactor.invokeRenderEvent();

    renderer.getActiveCamera().azimuth(ROTATION_DEGREES);
    interactor.animationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(true);

    interactor.invokeRenderEvent();

    interactor.animationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(false);
  });

  test("the draws outside a camera interaction are enabled again when it ends", () => {
    const interactor = vtkRenderWindowInteractor({ enabled: true });
    const renderer = vtkRenderer();
    interactor.setCurrentRenderer(renderer);
    skipStillFrames(interactor, renderer);

    interactor.startAnimationEvent(NO_ARGUMENTS);
    interactor.animationEvent(NO_ARGUMENTS);
    interactor.invokeRenderEvent();
    interactor.animationEvent(NO_ARGUMENTS);
    interactor.endAnimationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(true);
  });

  test("a camera change made while drawing does not count as a move", () => {
    const interactor = vtkRenderWindowInteractor({ enabled: true });
    const renderer = vtkRenderer();
    interactor.setCurrentRenderer(renderer);
    skipStillFrames(interactor, renderer);
    // Runs before the other RenderEvent handlers, as the draw itself does (vtk.js runs the higher priorities first)
    interactor.onRenderEvent(() => {
      renderer.getActiveCamera().setClippingRange(NEAR_PLANE, FAR_PLANE);
    }, 1);

    interactor.startAnimationEvent(NO_ARGUMENTS);
    interactor.animationEvent(NO_ARGUMENTS);
    interactor.invokeRenderEvent();
    interactor.animationEvent(NO_ARGUMENTS);

    expect(interactor.getEnableRender()).toBe(false);
  });
});
