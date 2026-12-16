import type {
  MeshLightStyle,
  MeshOverlayStyle,
  MeshOverlayStyles,
} from "@ogw_internal/stores/hybrid_viewer/entry_styler";
import { WHITE, rgbOf } from "@ogw_front/utils/rgb";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { lightColorOf } from "@ogw_internal/stores/data_style/light/attribute_no_data";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// The elements whose color the viewer gives a mesh's main actor, the first one present gives the mesh its look.
// Grids carry a polyhedra style too, but their look is their cells
const MAIN_ELEMENTS = ["cells", "polyhedra", "polygons", "edges", "points"] as const;

type MeshMainElement = (typeof MAIN_ELEMENTS)[number];

function meshMainElement(viewerId: ViewerId, meshId: MeshId): MeshMainElement | undefined {
  const style = useRemoteDataStyleState(viewerId).getStyle(meshId);
  return MAIN_ELEMENTS.find((element) => style[element] !== undefined);
}

function numberOf(style: StyleValues | undefined, key: string): number | undefined {
  const value = style?.[key];
  return typeof value === "number" ? value : undefined;
}

// The light actor of a mesh: its main element's color, whose alpha is the opacity, its points size and edges width
function meshLightStyle(viewerId: ViewerId, meshId: MeshId): MeshLightStyle {
  const style = useRemoteDataStyleState(viewerId).getStyle(meshId);
  const element = meshMainElement(viewerId, meshId);
  const sizes = {
    pointSize: numberOf(style.points, "size"),
    lineWidth: numberOf(style.edges, "width"),
  };
  // An image has no element: its opacity is its own
  if (element === undefined) {
    return { color: WHITE, opacity: numberOf(style, "opacity") ?? 1, ...sizes };
  }
  const color = lightColorOf(style[element]);
  if (!color) {
    return { color: WHITE, opacity: 1, ...sizes };
  }
  return { color: rgbOf(color), opacity: color.alpha, ...sizes };
}

function overlayStyle(
  viewerId: ViewerId,
  meshId: MeshId,
  element: "points" | "edges",
): MeshOverlayStyle {
  if (meshMainElement(viewerId, meshId) === element) {
    return { visibility: false, color: undefined };
  }
  const style = useRemoteDataStyleState(viewerId).getStyle(meshId)[element];
  return {
    visibility: style?.visibility === true,
    color: lightColorOf(style),
  };
}

function meshOverlayStyles(viewerId: ViewerId, meshId: MeshId): MeshOverlayStyles {
  return {
    points: overlayStyle(viewerId, meshId, "points"),
    edges: overlayStyle(viewerId, meshId, "edges"),
  };
}

export { meshLightStyle, meshMainElement, meshOverlayStyles };
export type { MeshMainElement };
