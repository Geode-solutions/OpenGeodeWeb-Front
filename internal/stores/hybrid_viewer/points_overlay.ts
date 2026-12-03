import type { HybridDbEntry, PointsOverlay } from "./vtk_types";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { RGB_MAX } from "./constants";
import { Representation } from "@kitware/vtk.js/Rendering/Core/Property/Constants";
import { Resolve } from "@kitware/vtk.js/Rendering/Core/Mapper/CoincidentTopologyHelper";
import { newInstance as newActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as newMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";

// Points drawn over the merged polydata of the entry, scaled like its actor, with its point size and the stored
// Points color (its alpha as their opacity), hidden until their visibility is set
function newPointsOverlay(entry: HybridDbEntry, color: ColorRGBA | undefined): PointsOverlay {
  const mapper = newMapper();
  mapper.setScalarVisibility(false);
  mapper.setResolveCoincidentTopology(Resolve.PolygonOffset);
  mapper.setInputData(entry.polydata);
  const actor = newActor();
  actor.setMapper(mapper);
  const property = actor.getProperty();
  property.setRepresentation(Representation.POINTS);
  property.setPointSize(entry.actor.getProperty().getPointSize());
  if (color) {
    property.setColor(color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX);
    property.setOpacity(color.alpha);
  }
  const [xScale = 1, yScale = 1, zScale = 1] = entry.actor.getScale();
  actor.setScale(xScale, yScale, zScale);
  actor.setVisibility(false);
  return { actor, mapper, visible: false };
}

export { newPointsOverlay };
