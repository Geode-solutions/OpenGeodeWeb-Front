import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightMeshPolyhedraColor } from "./color";
import { useLightMeshPolyhedraOpacity } from "./opacity";
import { useLightMeshPolyhedraVisibility } from "./visibility";

type LightMeshPolyhedraStyle = ReturnType<typeof useLightMeshPolyhedraColor> &
  ReturnType<typeof useLightMeshPolyhedraOpacity> &
  ReturnType<typeof useLightMeshPolyhedraVisibility>;

// The light getters and setters of the mesh polyhedra
export function useLightMeshPolyhedraStyle(viewerId: ViewerId): LightMeshPolyhedraStyle {
  return {
    ...useLightMeshPolyhedraColor(viewerId),
    ...useLightMeshPolyhedraOpacity(viewerId),
    ...useLightMeshPolyhedraVisibility(viewerId),
  };
}
