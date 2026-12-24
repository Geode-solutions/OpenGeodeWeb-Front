// The features around the 3D view: the layout of the viewers, the objects tree, the menu of the scene and what is on
// The view. Their texts are in i18n/locales, under `features.<id>`
import type { Feature, FeatureId } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";

const SCENE_ICONS = {
  "scene.background": "ph-image",
  "scene.font": "ph-text-aa",
  "scene.textColor": "ph-palette",
  "scene.orientationWidget": "ph-compass",
} as const satisfies Record<FeatureId, IconName>;

type SceneFeatureId = keyof typeof SCENE_ICONS;

// The settings behind each button of the menu of the scene
const BACKGROUND_SETTINGS: SceneFeatureId[] = ["scene.background"];
const TEXT_SETTINGS: SceneFeatureId[] = ["scene.font", "scene.textColor"];
const ORIENTATION_WIDGET_SETTINGS: SceneFeatureId[] = ["scene.orientationWidget"];

// By number of viewers
const LAYOUT_FEATURES: FeatureId[] = [
  "viewers.one",
  "viewers.two",
  "viewers.three",
  "viewers.four",
];

const ICONS: Record<FeatureId, IconName> = {
  ...SCENE_ICONS,
  "viewers.one": "ph-square",
  "viewers.two": "ph-columns",
  "viewers.three": "ph-layout",
  "viewers.four": "ph-squares-four",
  "viewers.sync": "ph-link-simple",
  "viewers.link": "ph-link-simple",
  "objectTree.panel": "ph-tree-structure",
  "objectTree.models": "ph-caret-double-left",
  "objectTree.search": "ph-magnifying-glass",
  "objectTree.sort": "ph-sort-ascending",
  "objectTree.filter": "ph-funnel-simple",
  "objectTree.fold": "ph-arrows-in-line-vertical",
  "view.projectCrs": "ph-globe-hemisphere-west",
  "view.compass": "ph-compass",
};

// On the rows of the objects tree
const ROW_ICONS: Record<FeatureId, IconName> = {
  "objectTree.focus": "ph-target",
  "objectTree.components": "ph-magnifying-glass-plus",
  "objectTree.physicalProperties": "ph-flask",
};

const VIEWER_FEATURES: Feature[] = [
  ...Object.entries(ICONS).map(([id, icon]) => ({ id, icon })),
  ...Object.entries(ROW_ICONS).map(([id, icon]) => ({ id, icon, repeated: true })),
];

export {
  BACKGROUND_SETTINGS,
  LAYOUT_FEATURES,
  ORIENTATION_WIDGET_SETTINGS,
  SCENE_ICONS,
  TEXT_SETTINGS,
  VIEWER_FEATURES,
};
export type { SceneFeatureId };
