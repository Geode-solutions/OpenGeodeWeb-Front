import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import type { vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";
import { newInstance as vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";

// A light viewable as the back sends it: a base64 .vtp of points on the z axis, joined by one line
function lightViewableAlongZ(heights: readonly number[]): string {
  const points = heights.map((height) => `0 0 ${height}`).join(" ");
  const connectivity = [...heights.keys()].join(" ");
  return btoa(
    `<VTKFile type="PolyData" version="0.1" byte_order="LittleEndian"><PolyData>` +
      `<Piece NumberOfPoints="${heights.length}" NumberOfVerts="0" NumberOfLines="1" NumberOfStrips="0" NumberOfPolys="0">` +
      `<Points><DataArray type="Float64" NumberOfComponents="3" format="ascii">${points}</DataArray></Points>` +
      `<Lines><DataArray type="Int32" Name="connectivity" format="ascii">${connectivity}</DataArray>` +
      `<DataArray type="Int32" Name="offsets" format="ascii">${heights.length}</DataArray></Lines>` +
      `</Piece></PolyData></VTKFile>`,
  );
}

function asGenericRenderWindow(fake: object): vtkGenericRenderWindow {
  // oxlint-disable-next-line no-unsafe-type-assertion -- the scene only calls getRenderer and getRenderWindow
  return fake as vtkGenericRenderWindow;
}

// The scene renders in a real vtk.js renderer, without a WebGL window
function useFakeRenderWindow(): ReturnType<typeof vtkRenderer> {
  const renderer = vtkRenderer();
  const renderWindow = { render: (): void => undefined };
  useHybridViewerCore("viewer_1").genericRenderWindow.value = asGenericRenderWindow({
    getRenderer: () => renderer,
    getRenderWindow: () => renderWindow,
  });
  return renderer;
}

export { lightViewableAlongZ, useFakeRenderWindow };
