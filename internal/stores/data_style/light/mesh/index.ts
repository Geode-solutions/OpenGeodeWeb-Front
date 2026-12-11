import { useLightMeshBase } from "./base_style";
import { useLightMeshCellsStyle } from "./cells/index";
import { useLightMeshEdgesStyle } from "./edges/index";
import { useLightMeshPointsStyle } from "./points/index";
import { useLightMeshPolygonsStyle } from "./polygons/index";
import { useLightMeshPolyhedraStyle } from "./polyhedra/index";

type LightMeshStyle = ReturnType<typeof useLightMeshBase> &
  ReturnType<typeof useLightMeshCellsStyle> &
  ReturnType<typeof useLightMeshEdgesStyle> &
  ReturnType<typeof useLightMeshPointsStyle> &
  ReturnType<typeof useLightMeshPolygonsStyle> &
  ReturnType<typeof useLightMeshPolyhedraStyle>;

// The light getters and setters of a mesh and of its elements
export function useLightMeshStyle(): LightMeshStyle {
  return {
    ...useLightMeshBase(),
    ...useLightMeshCellsStyle(),
    ...useLightMeshEdgesStyle(),
    ...useLightMeshPointsStyle(),
    ...useLightMeshPolygonsStyle(),
    ...useLightMeshPolyhedraStyle(),
  };
}
