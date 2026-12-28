import type { ComponentSize, CssColor, IconName, TestId, Title } from "@ogw_front/types/ui";
import type { FeatureGroup, FeatureId } from "@ogw_front/types/features";
import type { ViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

interface CameraOptionAction {
  title?: Title;
  testId: TestId;
  feature?: FeatureId;
  // Instead of a feature: the group of the ones in its menu
  opens?: FeatureGroup;
  icon: IconName;
  iconSize?: ComponentSize;
  color?: CssColor;
  action?: () => void;
  menu?: CameraOptionAction[];
}

// The buttons opening a panel
function panelOptions(tools: ViewToolbarTools): CameraOptionAction[] {
  return [
    {
      testId: "cameraOrientationButton",
      feature: "viewerTools.cameraOrientation",
      icon: "ph-arrows-clockwise",
      action: (): void => {
        tools.toggleTool(tools.showCameraOrientation);
      },
    },
    {
      testId: "cameraManagerButton",
      feature: "viewerTools.cameraManager",
      icon: "ph-video-camera",
      action: (): void => {
        tools.toggleTool(tools.showCameraManager);
      },
    },
    {
      testId: "screenshotButton",
      feature: "viewerTools.screenshot",
      icon: "ph-camera",
      action: (): void => {
        tools.toggleTool(tools.showScreenshot);
      },
    },
  ];
}

// The buttons opening the scene controls
function controlOptions(tools: ViewToolbarTools): CameraOptionAction[] {
  return [
    {
      testId: "zScalingButton",
      feature: "viewerTools.zScaling",
      icon: "ph-arrows-down-up",
      action: (): void => {
        tools.toggleTool(tools.showZScaling);
      },
    },
    {
      testId: "clippingPlanesButton",
      feature: "viewerTools.clippingPlanes",
      icon: "ph-scissors",
      color: tools.showClippingPlanes.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showClippingPlanes);
      },
    },
  ];
}

// The buttons opening the filters
function filterOptions(tools: ViewToolbarTools): CameraOptionAction[] {
  return [
    {
      testId: "shrinkFilterButton",
      feature: "viewerTools.shrinkFilter",
      icon: "ph-arrows-in",
      color: tools.showShrinkFilter.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showShrinkFilter);
      },
    },
    {
      testId: "explodeFilterButton",
      feature: "viewerTools.explodeFilter",
      icon: "ph-arrows-out",
      color: tools.showExplodeFilter.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showExplodeFilter);
      },
    },
    {
      testId: "thresholdFilterButton",
      feature: "viewerTools.thresholdFilter",
      icon: "ph-funnel-simple",
      color: tools.showThresholdFilter.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showThresholdFilter);
      },
    },
  ];
}

function rulerOption(tools: ViewToolbarTools): CameraOptionAction {
  return {
    testId: "rulerButton",
    feature: "viewerTools.ruler",
    icon: "ph-ruler",
    color: tools.showRuler.value ? "primary" : undefined,
    action: (): void => {
      tools.toggleTool(tools.showRuler);
    },
  };
}

export { controlOptions, filterOptions, panelOptions, rulerOption };
export type { CameraOptionAction };
