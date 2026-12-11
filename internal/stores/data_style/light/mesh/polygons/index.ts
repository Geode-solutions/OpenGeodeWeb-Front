import { useLightMeshPolygonsColor } from "./color";
import { useLightMeshPolygonsOpacity } from "./opacity";
import { useLightMeshPolygonsVisibility } from "./visibility";

type LightMeshPolygonsStyle = ReturnType<typeof useLightMeshPolygonsColor> &
  ReturnType<typeof useLightMeshPolygonsOpacity> &
  ReturnType<typeof useLightMeshPolygonsVisibility>;

// The light getters and setters of the mesh polygons
export function useLightMeshPolygonsStyle(): LightMeshPolygonsStyle {
  return {
    ...useLightMeshPolygonsColor(),
    ...useLightMeshPolygonsOpacity(),
    ...useLightMeshPolygonsVisibility(),
  };
}
