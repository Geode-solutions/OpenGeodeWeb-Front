import type { HybridDbEntry, HybridPart } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import { newInstance as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import { newInstance as vtkPolyData } from "@kitware/vtk.js/Common/DataModel/PolyData";

// A part whose points stand on the z axis, at the given heights
function partAlongZ(heights: readonly number[], componentVisible = true): HybridPart {
  const coordinates = Float64Array.from(heights.flatMap((height) => [0, 0, height]));
  const polydata = vtkPolyData();
  polydata.getPoints().setData(Float64Array.from(coordinates), 3);
  const mapper = vtkMapper();
  mapper.setInputData(polydata);
  const actor = vtkActor();
  actor.setMapper(mapper);
  return { actor, polydata, mapper, compactPoints: coordinates, componentVisible };
}

function entryOf(parts: Record<string, HybridPart>, modelVisible = true): HybridDbEntry {
  return { parts, modelVisible };
}

export { entryOf, partAlongZ };
