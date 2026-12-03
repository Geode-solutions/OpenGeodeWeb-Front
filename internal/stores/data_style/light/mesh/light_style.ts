import type {
  ColorRGB,
  EdgeWidth,
  Opacity,
  PointSize,
} from "@geode/opengeodeweb-viewer/schema_types";
import { constantOf, rgbOf } from "@ogw_internal/stores/data_style/light/model/light_colors";
import type { MeshId } from "@ogw_front/types/identifiers";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

// The elements whose color the viewer gives a mesh's main actor, the first one present gives the mesh its look
const MAIN_ELEMENTS = ["polyhedra", "polygons", "cells", "edges", "points"] as const;

type MeshMainElement = (typeof MAIN_ELEMENTS)[number];

interface MeshLightStyle {
  color: ColorRGB;
  opacity: Opacity;
  pointSize: PointSize | undefined;
  lineWidth: EdgeWidth | undefined;
}

const WHITE: ColorRGB = { red: 255, green: 255, blue: 255 };

function meshMainElement(meshId: MeshId): MeshMainElement | undefined {
  const style = useDataStyleState().getStyle(meshId);
  return MAIN_ELEMENTS.find((element) => style[element] !== undefined);
}

function numberOf(style: StyleValues | undefined, key: string): number | undefined {
  const value = style?.[key];
  return typeof value === "number" ? value : undefined;
}

// The light actor of a mesh: its main element's color, whose alpha is the opacity, its points size and edges width
function meshLightStyle(meshId: MeshId): MeshLightStyle {
  const style = useDataStyleState().getStyle(meshId);
  const element = meshMainElement(meshId);
  const sizes = {
    pointSize: numberOf(style.points, "size"),
    lineWidth: numberOf(style.edges, "width"),
  };
  if (element === undefined) {
    return { color: WHITE, opacity: 1, ...sizes };
  }
  const color = constantOf(style[element]);
  if (!color) {
    return { color: WHITE, opacity: 1, ...sizes };
  }
  return { color: rgbOf(color), opacity: color.alpha, ...sizes };
}

export { meshLightStyle, meshMainElement };
export type { MeshLightStyle, MeshMainElement };
