import { useLightMeshPointsColor } from "./color";
import { useLightMeshPointsOpacity } from "./opacity";
import { useLightMeshPointsSize } from "./size";
import { useLightMeshPointsVisibility } from "./visibility";

type LightMeshPointsStyle = ReturnType<typeof useLightMeshPointsColor> &
  ReturnType<typeof useLightMeshPointsOpacity> &
  ReturnType<typeof useLightMeshPointsSize> &
  ReturnType<typeof useLightMeshPointsVisibility>;

// The light getters and setters of the mesh points
export function useLightMeshPointsStyle(): LightMeshPointsStyle {
  return {
    ...useLightMeshPointsColor(),
    ...useLightMeshPointsOpacity(),
    ...useLightMeshPointsSize(),
    ...useLightMeshPointsVisibility(),
  };
}
