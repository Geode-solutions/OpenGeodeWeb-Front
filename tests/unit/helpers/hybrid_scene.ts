import type { CameraOptions, vtkCamera } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { applyCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera_helpers";
import { getCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera_animation";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import type { vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";
import { newInstance as vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";

// A light viewable as the back sends it: a base64 .vtp of points joined by one line
function lightViewableThrough(positions: readonly (readonly number[])[]): string {
  const points = positions.map((position) => position.join(" ")).join(" ");
  const connectivity = [...positions.keys()].join(" ");
  return btoa(
    `<VTKFile type="PolyData" version="0.1" byte_order="LittleEndian"><PolyData>` +
      `<Piece NumberOfPoints="${positions.length}" NumberOfVerts="0" NumberOfLines="1" NumberOfStrips="0" NumberOfPolys="0">` +
      `<Points><DataArray type="Float64" NumberOfComponents="3" format="ascii">${points}</DataArray></Points>` +
      `<Lines><DataArray type="Int32" Name="connectivity" format="ascii">${connectivity}</DataArray>` +
      `<DataArray type="Int32" Name="offsets" format="ascii">${positions.length}</DataArray></Lines>` +
      `</Piece></PolyData></VTKFile>`,
  );
}

// Its points are on the z axis
function lightViewableAlongZ(heights: readonly number[]): string {
  return lightViewableThrough(heights.map((height) => [0, 0, height]));
}

function asGenericRenderWindow(fake: object): vtkGenericRenderWindow {
  // oxlint-disable-next-line no-unsafe-type-assertion -- the scene only calls getRenderer and getRenderWindow, the viewer close getInteractor and delete
  return fake as vtkGenericRenderWindow;
}

// The scene renders in a real vtk.js renderer, without a WebGL window. The viewer may close after the test that set
// It, e.g. on the reset of a later integration test file: its close disposes the window and its interactor
function useFakeRenderWindow(
  viewerId = "viewer_1",
  size: readonly number[] = [0, 0],
): ReturnType<typeof vtkRenderer> {
  const renderer = vtkRenderer();
  const renderWindow = { render: (): void => undefined };
  const interactor = { disable: (): void => undefined, delete: (): void => undefined };
  const screen = { getSize: (): readonly number[] => size };
  useHybridViewerCore(viewerId).genericRenderWindow.value = asGenericRenderWindow({
    getRenderer: () => renderer,
    getRenderWindow: () => renderWindow,
    getApiSpecificRenderWindow: () => screen,
    getInteractor: () => interactor,
    delete: (): void => undefined,
  });
  return renderer;
}

// The camera the user moves
function localCamera(viewerId = "viewer_1"): vtkCamera {
  return requireRenderWindow(useHybridViewerCore(viewerId).genericRenderWindow)
    .getRenderer()
    .getActiveCamera();
}

// As a move of the mouse does
function moveLocalCamera(viewerId: string, options: Partial<CameraOptions>): void {
  const camera = localCamera(viewerId);
  applyCameraOptions(camera, options);
  Object.assign(useHybridViewerStore(viewerId).camera_options, getCameraOptions(camera));
}

export {
  lightViewableAlongZ,
  lightViewableThrough,
  localCamera,
  moveLocalCamera,
  useFakeRenderWindow,
};
