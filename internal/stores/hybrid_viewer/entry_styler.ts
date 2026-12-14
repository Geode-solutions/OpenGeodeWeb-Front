import type {
  ColorRGB,
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
  Visibility,
} from "@geode/opengeodeweb-viewer/schema_types";
import { OPAQUE_WHITE, WHITE } from "@ogw_front/utils/rgb";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import { POINTS_DEFAULT_SIZE } from "@ogw_front/utils/default_styles/constants";
import type { PartId } from "./vtk_types";

// The light actor of a mesh: its color, whose alpha is the opacity, its points size and edges width
interface MeshLightStyle {
  color: ColorRGB;
  opacity: Opacity;
  pointSize: PointSize | undefined;
  lineWidth: EdgeWidth | undefined;
}

// The points and edges drawn over a mesh whose main element they are not: their visibility and color
interface MeshOverlayStyle {
  visibility: Visibility;
  color: ColorRGBA | undefined;
}

interface MeshOverlayStyles {
  points: MeshOverlayStyle;
  edges: MeshOverlayStyle;
}

// The corners size, the edges and the points visibility the viewer gives a model
interface ModelLightStyle {
  pointSize: PointSize;
  edges: { visibility: Visibility; width: EdgeWidth };
  pointsVisibility: Visibility;
}

// What the light entries are drawn with, read from the stored styles. The data style store registers it, so the
// Hybrid viewer reads the styles without importing the data style store
interface EntryStyler {
  partColors: (
    dataId: DataId,
    partIds: readonly PartId[],
    componentTypes: Readonly<Record<ModelComponentId, ModelComponentType>> | undefined,
  ) => Record<PartId, ColorRGBA>;
  meshStyle: (meshId: DataId) => MeshLightStyle;
  meshOverlayStyles: (meshId: DataId) => MeshOverlayStyles;
  modelStyle: (modelId: DataId) => ModelLightStyle;
  hiddenComponentIds: (modelId: DataId) => Promise<Set<PartId>>;
}

const HIDDEN_OVERLAY: MeshOverlayStyle = { visibility: false, color: undefined };

// Until the data style store registers its styler: white opaque parts, nothing drawn over them, nothing hidden
const DEFAULT_STYLER: EntryStyler = {
  partColors: (_dataId, partIds) =>
    Object.fromEntries(partIds.map((partId) => [partId, OPAQUE_WHITE])),
  meshStyle: () => ({ color: WHITE, opacity: 1, pointSize: undefined, lineWidth: undefined }),
  meshOverlayStyles: () => ({ points: HIDDEN_OVERLAY, edges: HIDDEN_OVERLAY }),
  modelStyle: () => ({
    pointSize: POINTS_DEFAULT_SIZE,
    edges: { visibility: false, width: 1 },
    pointsVisibility: false,
  }),
  hiddenComponentIds: async () => {
    await Promise.resolve();
    return new Set();
  },
};

let registeredStyler: EntryStyler = DEFAULT_STYLER;

function registerEntryStyler(styler: EntryStyler): void {
  registeredStyler = styler;
}

function entryStyler(): EntryStyler {
  return registeredStyler;
}

export { entryStyler, registerEntryStyler };
export type { EntryStyler, MeshLightStyle, MeshOverlayStyle, MeshOverlayStyles, ModelLightStyle };
