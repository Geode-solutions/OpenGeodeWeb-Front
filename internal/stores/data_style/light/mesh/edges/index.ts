import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightMeshEdgesColor } from "./color";
import { useLightMeshEdgesOpacity } from "./opacity";
import { useLightMeshEdgesVisibility } from "./visibility";
import { useLightMeshEdgesWidth } from "./width";

type LightMeshEdgesStyle = ReturnType<typeof useLightMeshEdgesColor> &
  ReturnType<typeof useLightMeshEdgesOpacity> &
  ReturnType<typeof useLightMeshEdgesVisibility> &
  ReturnType<typeof useLightMeshEdgesWidth>;

// The light getters and setters of the mesh edges
export function useLightMeshEdgesStyle(viewerId: ViewerId): LightMeshEdgesStyle {
  return {
    ...useLightMeshEdgesColor(viewerId),
    ...useLightMeshEdgesOpacity(viewerId),
    ...useLightMeshEdgesVisibility(viewerId),
    ...useLightMeshEdgesWidth(viewerId),
  };
}
