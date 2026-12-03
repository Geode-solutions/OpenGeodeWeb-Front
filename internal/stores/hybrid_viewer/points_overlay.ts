import type { HybridDbEntry, PointsOverlay } from "./vtk_types";
import { Representation } from "@kitware/vtk.js/Rendering/Core/Property/Constants";
import { Resolve } from "@kitware/vtk.js/Rendering/Core/Mapper/CoincidentTopologyHelper";
import { newInstance as newActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as newMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";

// Points drawn in their own color over the merged polydata of the entry, scaled like its actor and hidden until
// Their visibility is set
function newPointsOverlay(entry: HybridDbEntry): PointsOverlay {
  const mapper = newMapper();
  mapper.setScalarVisibility(false);
  mapper.setResolveCoincidentTopology(Resolve.PolygonOffset);
  mapper.setInputData(entry.polydata);
  const actor = newActor();
  actor.setMapper(mapper);
  actor.getProperty().setRepresentation(Representation.POINTS);
  const [xScale = 1, yScale = 1, zScale = 1] = entry.actor.getScale();
  actor.setScale(xScale, yScale, zScale);
  actor.setVisibility(false);
  return { actor, mapper, visible: false };
}

export { newPointsOverlay };
