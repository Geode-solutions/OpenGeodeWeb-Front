import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightMeshCellsColor } from "./color";
import { useLightMeshCellsOpacity } from "./opacity";
import { useLightMeshCellsVisibility } from "./visibility";

type LightMeshCellsStyle = ReturnType<typeof useLightMeshCellsColor> &
  ReturnType<typeof useLightMeshCellsOpacity> &
  ReturnType<typeof useLightMeshCellsVisibility>;

// The light getters and setters of the mesh cells
export function useLightMeshCellsStyle(viewerId: ViewerId): LightMeshCellsStyle {
  return {
    ...useLightMeshCellsColor(viewerId),
    ...useLightMeshCellsOpacity(viewerId),
    ...useLightMeshCellsVisibility(viewerId),
  };
}
