// The features of the view toolbar. Their texts are in i18n/locales, under `features.<id>`
import type { Feature } from "@ogw_front/types/features";
import type { IconName } from "@ogw_front/types/ui";

const TOOLBAR_ICONS = {
  resetCamera: { icon: "ph-cube-focus" },
  centerOnClick: { icon: "ph-crosshair-simple" },
  zoomToBox: { icon: "ph-magnifying-glass-plus" },
  highlightOnHover: { icon: "ph-cursor-click" },
  cameraOrientation: { icon: "ph-arrows-clockwise" },
  cameraManager: { icon: "ph-video-camera" },
  screenshot: { icon: "ph-camera" },
  gridScale: { icon: "ph-grid-four" },
  zScaling: { icon: "ph-arrows-down-up" },
  clippingPlanes: { icon: "ph-scissors" },
  shrinkFilter: { icon: "ph-arrows-in" },
  explodeFilter: { icon: "ph-arrows-out" },
  thresholdFilter: { icon: "ph-funnel-simple" },
  ruler: { icon: "ph-ruler" },
} as const satisfies Record<string, { icon: IconName }>;

type ToolbarFeatureId = keyof typeof TOOLBAR_ICONS;

interface ToolbarFeature {
  feature: ToolbarFeatureId;
  icon: IconName;
}

// What a button of the toolbar takes from its feature
function toolbarFeature(id: ToolbarFeatureId): ToolbarFeature {
  return { feature: id, icon: TOOLBAR_ICONS[id].icon };
}

const VIEW_TOOLBAR_FEATURES: Feature[] = Object.entries(TOOLBAR_ICONS).map(([id, { icon }]) => ({
  id,
  icon,
}));

export { VIEW_TOOLBAR_FEATURES, toolbarFeature };
export type { ToolbarFeatureId };
