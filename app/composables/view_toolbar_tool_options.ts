import type { ComponentSize, CssColor, IconName, TestId, Title } from "@ogw_front/types/ui";
import type { FeatureId } from "@ogw_front/types/features";
import type { ViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";
import { toolbarFeature } from "@ogw_front/utils/view_toolbar_features";

interface CameraOptionAction {
  title?: Title;
  testId: TestId;
  // None for the entries of a menu
  feature?: FeatureId;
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
      ...toolbarFeature("cameraOrientation"),
      action: (): void => {
        tools.toggleTool(tools.showCameraOrientation);
      },
    },
    {
      testId: "cameraManagerButton",
      ...toolbarFeature("cameraManager"),
      action: (): void => {
        tools.toggleTool(tools.showCameraManager);
      },
    },
    {
      testId: "screenshotButton",
      ...toolbarFeature("screenshot"),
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
      ...toolbarFeature("zScaling"),
      action: (): void => {
        tools.toggleTool(tools.showZScaling);
      },
    },
    {
      testId: "clippingPlanesButton",
      ...toolbarFeature("clippingPlanes"),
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
      ...toolbarFeature("shrinkFilter"),
      color: tools.showShrinkFilter.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showShrinkFilter);
      },
    },
    {
      testId: "explodeFilterButton",
      ...toolbarFeature("explodeFilter"),
      color: tools.showExplodeFilter.value ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.showExplodeFilter);
      },
    },
    {
      testId: "thresholdFilterButton",
      ...toolbarFeature("thresholdFilter"),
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
    ...toolbarFeature("ruler"),
    color: tools.showRuler.value ? "primary" : undefined,
    action: (): void => {
      tools.toggleTool(tools.showRuler);
    },
  };
}

export { controlOptions, filterOptions, panelOptions, rulerOption };
export type { CameraOptionAction };
