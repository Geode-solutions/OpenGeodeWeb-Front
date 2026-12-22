import {
  type CameraOptionAction,
  controlOptions,
  filterOptions,
  panelOptions,
  rulerOption,
} from "@ogw_front/composables/view_toolbar_tool_options";
import type { ViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { toolbarFeature } from "@ogw_front/utils/view_toolbar_features";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

type HybridViewerStore = ReturnType<typeof useHybridViewerStore>;

function pickingOptions(
  hybridViewerStore: HybridViewerStore,
  tools: ViewToolbarTools,
): CameraOptionAction[] {
  return [
    {
      testId: "resetCameraButton",
      ...toolbarFeature("resetCamera"),
      action: (): void => {
        hybridViewerStore.resetCamera();
      },
    },
    {
      testId: "centerOnClickButton",
      ...toolbarFeature("centerOnClick"),
      color: hybridViewerStore.is_picking ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.is_picking);
      },
    },
    {
      testId: "zoomToBoxButton",
      ...toolbarFeature("zoomToBox"),
      color: hybridViewerStore.is_zoom_box_active ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.is_zoom_box_active);
      },
    },
  ];
}

function hoverHighlightOption(
  hybridViewerStore: HybridViewerStore,
  tools: ViewToolbarTools,
): CameraOptionAction {
  return {
    testId: "highlightOnHoverButton",
    ...toolbarFeature("highlightOnHover"),
    color: hybridViewerStore.is_hover_highlight ? "primary" : undefined,
    action: hybridViewerStore.is_hover_highlight ? tools.stopHoverHighlight : undefined,
    menu: [
      {
        title: "Cells",
        testId: "highlightOnHoverCellsButton",
        icon: "ph-selection-all",
        action: (): void => {
          tools.toggleHoverHighlight("CELL");
        },
      },
      {
        title: "Points",
        testId: "highlightOnHoverPointsButton",
        icon: "ph-selection",
        action: (): void => {
          tools.toggleHoverHighlight("POINT");
        },
      },
    ],
  };
}

function gridScaleOption(hybridViewerStore: HybridViewerStore): CameraOptionAction {
  return {
    testId: "gridScaleButton",
    ...toolbarFeature("gridScale"),
    color: hybridViewerStore.gridScale ? "primary" : undefined,
    action: (): void => {
      void hybridViewerStore.setGridScale(!hybridViewerStore.gridScale);
    },
  };
}

// The buttons of the view toolbar
function useViewToolbarOptions(
  viewerId: ViewerId,
  tools: ViewToolbarTools,
): ComputedRef<CameraOptionAction[]> {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  return computed<CameraOptionAction[]>(() => [
    ...pickingOptions(hybridViewerStore, tools),
    hoverHighlightOption(hybridViewerStore, tools),
    ...panelOptions(tools),
    gridScaleOption(hybridViewerStore),
    ...controlOptions(tools),
    ...filterOptions(tools),
    rulerOption(tools),
  ]);
}

export { useViewToolbarOptions };
