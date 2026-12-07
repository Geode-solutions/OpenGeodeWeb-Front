import type {
  ColorRGB,
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { lightColorOf } from "@ogw_internal/stores/data_style/light/attribute_no_data";
import { rgbOf } from "@ogw_internal/stores/data_style/light/model/light_colors";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// The elements whose color the viewer gives a mesh's main actor, the first one present gives the mesh its look.
// Grids carry a polyhedra style too, but their look is their cells
const MAIN_ELEMENTS = ["cells", "polyhedra", "polygons", "edges", "points"] as const;

type MeshMainElement = (typeof MAIN_ELEMENTS)[number];

interface MeshLightStyle {
  color: ColorRGB;
  opacity: Opacity;
  pointSize: PointSize | undefined;
  lineWidth: EdgeWidth | undefined;
}

const WHITE: ColorRGB = { red: 255, green: 255, blue: 255 };

function meshMainElement(meshId: MeshId): MeshMainElement | undefined {
  const style = useRemoteDataStyleState().getStyle(meshId);
  return MAIN_ELEMENTS.find((element) => style[element] !== undefined);
}

function numberOf(style: StyleValues | undefined, key: string): number | undefined {
  const value = style?.[key];
  return typeof value === "number" ? value : undefined;
}

// The light actor of a mesh: its main element's color, whose alpha is the opacity, its points size and edges width
function meshLightStyle(meshId: MeshId): MeshLightStyle {
  const style = useRemoteDataStyleState().getStyle(meshId);
  const element = meshMainElement(meshId);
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

// The points and edges drawn over a mesh whose main element they are not: their visibility and color
interface MeshOverlayStyle {
  visibility: Visibility;
  color: ColorRGBA | undefined;
}

function overlayStyle(meshId: MeshId, element: "points" | "edges"): MeshOverlayStyle {
  if (meshMainElement(meshId) === element) {
    return { visibility: false, color: undefined };
  }
  const style = useRemoteDataStyleState().getStyle(meshId)[element];
  return {
    visibility: style?.visibility === true,
    color: lightColorOf(style),
  };
}

function meshOverlayStyles(meshId: MeshId): { points: MeshOverlayStyle; edges: MeshOverlayStyle } {
  return { points: overlayStyle(meshId, "points"), edges: overlayStyle(meshId, "edges") };
}

export { meshLightStyle, meshMainElement, meshOverlayStyles };
export type { MeshLightStyle, MeshMainElement, MeshOverlayStyle };
