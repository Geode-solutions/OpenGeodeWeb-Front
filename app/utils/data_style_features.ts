// The settings of the context menu of an object, shared by all its panels. Their texts are in i18n/locales, under
// `features.<id>`
import type { Feature, FeatureId } from "@ogw_front/types/features";
import type { IconName, TabName } from "@ogw_front/types/ui";
import type { ColoringType } from "@ogw_front/types/attribute";

const VISIBILITY_ICON = "ph-fill ph-eye";
const COLORING_ICON = "ph-paint-bucket";

const SETTING_ICONS = {
  "dataStyle.visibility": VISIBILITY_ICON,
  "dataStyle.visibility.model": VISIBILITY_ICON,
  "dataStyle.visibility.type": VISIBILITY_ICON,
  "dataStyle.visibility.component": VISIBILITY_ICON,
  "dataStyle.visibility.edges": VISIBILITY_ICON,
  "dataStyle.visibility.points": VISIBILITY_ICON,
  "dataStyle.width": "ph-ruler",
  "dataStyle.size": "ph-ruler",
  "dataStyle.coloring": COLORING_ICON,
  "dataStyle.coloring.type": COLORING_ICON,
  "dataStyle.coloring.component": COLORING_ICON,
  "dataStyle.opacity": "ph-drop-half",
} as const satisfies Record<FeatureId, IconName>;

type DataStyleFeatureId = keyof typeof SETTING_ICONS;

// Behind the coloring: its styles, by the value of the style, then the settings of the attributes
const COLORING_ICONS = {
  "dataStyle.coloring.constant": "ph-palette",
  "dataStyle.coloring.random": "ph-shuffle",
  "dataStyle.coloring.textures": "ph-image",
  "dataStyle.coloring.vertex": "ph-dots-nine",
  "dataStyle.coloring.edge": "ph-line-segments",
  "dataStyle.coloring.cell": "ph-grid-four",
  "dataStyle.coloring.polygon": "ph-polygon",
  "dataStyle.coloring.polyhedron": "ph-cube",
  "dataStyle.coloring.colorMap": "ph-gradient",
  "dataStyle.coloring.range": "ph-arrows-horizontal",
  "dataStyle.coloring.noDataColor": "ph-selection-slash",
  "dataStyle.coloring.timeStep": "ph-clock",
} as const satisfies Record<FeatureId, IconName>;

const DATA_STYLE_GROUP = "dataStyle";
const COLORING_FEATURE = "dataStyle.coloring";
// What is colored in a model: all the components of a type, or a single one
type ColoringScope = "type" | "component";

// The settings behind each button of the menu
const COLOR_SETTINGS: DataStyleFeatureId[] = ["dataStyle.coloring", "dataStyle.opacity"];
const FILL_SETTINGS: DataStyleFeatureId[] = ["dataStyle.visibility", ...COLOR_SETTINGS];
const MODEL_SETTINGS: DataStyleFeatureId[] = [
  "dataStyle.visibility.model",
  "dataStyle.visibility.type",
  "dataStyle.visibility.component",
  ...COLOR_SETTINGS,
  "dataStyle.coloring.type",
  "dataStyle.coloring.component",
];
const POINTS_SETTINGS: DataStyleFeatureId[] = [
  "dataStyle.visibility.points",
  ...COLOR_SETTINGS,
  "dataStyle.size",
];
const EDGES_SETTINGS: DataStyleFeatureId[] = [
  "dataStyle.visibility.edges",
  ...COLOR_SETTINGS,
  "dataStyle.width",
];
const IMAGE_SETTINGS: DataStyleFeatureId[] = ["dataStyle.visibility", "dataStyle.opacity"];

// The settings that are not the same in each tab of the style of a model
const MODEL_TAB_SETTINGS: Partial<Record<TabName, DataStyleFeatureId[]>> = {
  model: ["dataStyle.visibility.model"],
  type: ["dataStyle.visibility.type", "dataStyle.coloring.type"],
  component: ["dataStyle.visibility.component", "dataStyle.coloring.component"],
};

const DATA_STYLE_FEATURES: Feature[] = Object.entries({ ...SETTING_ICONS, ...COLORING_ICONS }).map(
  ([id, icon]) => ({ id, icon }),
);

function coloringFeatureId(style: ColoringType): FeatureId {
  return `${COLORING_FEATURE}.${style}`;
}

export {
  COLORING_FEATURE,
  DATA_STYLE_FEATURES,
  DATA_STYLE_GROUP,
  EDGES_SETTINGS,
  FILL_SETTINGS,
  IMAGE_SETTINGS,
  MODEL_SETTINGS,
  MODEL_TAB_SETTINGS,
  POINTS_SETTINGS,
  SETTING_ICONS,
  coloringFeatureId,
};
export type { ColoringScope, DataStyleFeatureId };
