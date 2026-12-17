import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightMeshPolygonsColor } from "./color";
import { useLightMeshPolygonsOpacity } from "./opacity";
import { useLightMeshPolygonsVisibility } from "./visibility";

type LightMeshPolygonsStyle = ReturnType<typeof useLightMeshPolygonsColor> &
  ReturnType<typeof useLightMeshPolygonsOpacity> &
  ReturnType<typeof useLightMeshPolygonsVisibility>;

// The light getters and setters of the mesh polygons
export function useLightMeshPolygonsStyle(viewerId: ViewerId): LightMeshPolygonsStyle {
  return {
    ...useLightMeshPolygonsColor(viewerId),
    ...useLightMeshPolygonsOpacity(viewerId),
    ...useLightMeshPolygonsVisibility(viewerId),
  };
}
