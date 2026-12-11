import { useLightMeshPolyhedraColor } from "./color";
import { useLightMeshPolyhedraOpacity } from "./opacity";
import { useLightMeshPolyhedraVisibility } from "./visibility";

type LightMeshPolyhedraStyle = ReturnType<typeof useLightMeshPolyhedraColor> &
  ReturnType<typeof useLightMeshPolyhedraOpacity> &
  ReturnType<typeof useLightMeshPolyhedraVisibility>;

// The light getters and setters of the mesh polyhedra
export function useLightMeshPolyhedraStyle(): LightMeshPolyhedraStyle {
  return {
    ...useLightMeshPolyhedraColor(),
    ...useLightMeshPolyhedraOpacity(),
    ...useLightMeshPolyhedraVisibility(),
  };
}
