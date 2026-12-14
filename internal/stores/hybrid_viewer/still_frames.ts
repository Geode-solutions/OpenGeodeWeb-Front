import type { vtkRenderWindowInteractor } from "@kitware/vtk.js/Rendering/Core/RenderWindowInteractor";
import type { vtkRenderer } from "./vtk_types";

// While the camera is handled (a button held on the viewer), vtk.js draws every animation frame, whether the camera
// Moved or not: a still press redraws the same image at the screen rate, which saturates a machine without a GPU.
// Each frame of that loop now draws only when the camera changed since the last drawn frame. The loop itself stays
// Vtk.js': it fires Animation before each draw, which honours enableRender, and RenderEvent after it

// SetEnableRender is a setter of vtk.js (macro.setGet, beside getEnableRender) that its typings leave out
type FrameLoopInteractor = vtkRenderWindowInteractor & {
  setEnableRender: (enableRender: boolean) => boolean;
};

const NOT_DRAWN = -1;

function skipStillFrames(interactor: vtkRenderWindowInteractor, renderer: vtkRenderer): void {
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js API boundary: the setter exists at runtime.
  const frameLoop = interactor as FrameLoopInteractor;
  // The camera time once drawn: the changes the draw itself makes (e.g. the clipping range) are not moves
  let drawnCameraTime = NOT_DRAWN;
  interactor.onStartAnimation(() => {
    drawnCameraTime = NOT_DRAWN;
  });
  interactor.onAnimation(() => {
    frameLoop.setEnableRender(renderer.getActiveCamera().getMTime() > drawnCameraTime);
  });
  interactor.onRenderEvent(() => {
    drawnCameraTime = renderer.getActiveCamera().getMTime();
  });
  interactor.onEndAnimation(() => {
    frameLoop.setEnableRender(true);
  });
}

export { skipStillFrames };
