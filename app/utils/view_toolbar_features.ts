// The features of the view toolbar. Their texts are in i18n/locales, under `features.<id>`
import type { Feature, FeatureId } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";

const TOOLBAR_ICONS = {
  "viewerTools.resetCamera": "ph-cube-focus",
  "viewerTools.centerOnClick": "ph-crosshair-simple",
  "viewerTools.zoomToBox": "ph-magnifying-glass-plus",
  "viewerTools.cameraOrientation": "ph-arrows-clockwise",
  "viewerTools.cameraManager": "ph-video-camera",
  "viewerTools.screenshot": "ph-camera",
  "viewerTools.gridScale": "ph-grid-four",
  "viewerTools.zScaling": "ph-arrows-down-up",
  "viewerTools.clippingPlanes": "ph-scissors",
  "viewerTools.shrinkFilter": "ph-arrows-in",
  "viewerTools.explodeFilter": "ph-arrows-out",
  "viewerTools.thresholdFilter": "ph-funnel-simple",
  "viewerTools.ruler": "ph-ruler",
  "highlight.cells": "ph-selection-all",
  "highlight.points": "ph-selection",
} as const satisfies Record<FeatureId, IconName>;

type ToolbarFeatureId = keyof typeof TOOLBAR_ICONS;

interface ToolbarFeature {
  feature: ToolbarFeatureId;
  icon: IconName;
}

// What a button of the toolbar takes from its feature
function toolbarFeature(id: ToolbarFeatureId): ToolbarFeature {
  return { feature: id, icon: TOOLBAR_ICONS[id] };
}

const VIEW_TOOLBAR_FEATURES: Feature[] = Object.entries(TOOLBAR_ICONS).map(([id, icon]) => ({
  id,
  icon,
}));

export { VIEW_TOOLBAR_FEATURES, toolbarFeature };
export type { ToolbarFeatureId };
