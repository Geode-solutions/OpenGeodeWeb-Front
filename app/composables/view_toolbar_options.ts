import {
  type CameraOptionAction,
  controlOptions,
  filterOptions,
  panelOptions,
  rulerOption,
} from "@ogw_front/composables/view_toolbar_tool_options";
import type { ViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerId } from "@ogw_front/composables/viewer_id";

type HybridViewerStore = ReturnType<typeof useHybridViewerStore>;

function pickingOptions(
  hybridViewerStore: HybridViewerStore,
  tools: ViewToolbarTools,
): CameraOptionAction[] {
  return [
    {
      testId: "resetCameraButton",
      tooltip: "Reset camera",
      icon: "ph-cube-focus",
      action: (): void => {
        hybridViewerStore.resetCamera();
      },
    },
    {
      testId: "centerOnClickButton",
      tooltip: "Center on click",
      icon: "ph-crosshair-simple",
      color: hybridViewerStore.is_picking ? "primary" : undefined,
      action: (): void => {
        tools.toggleTool(tools.is_picking);
      },
    },
    {
      testId: "zoomToBoxButton",
      tooltip: "Zoom to box",
      icon: "ph-magnifying-glass-plus",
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
    tooltip: "Highlight on hover",
    icon: "ph-cursor-click",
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
    tooltip: "Toggle grid scale",
    icon: "ph-grid-four",
    color: hybridViewerStore.gridScale ? "primary" : undefined,
    action: (): void => {
      void hybridViewerStore.setGridScale(!hybridViewerStore.gridScale);
    },
  };
}

// The buttons of the view toolbar
function useViewToolbarOptions(tools: ViewToolbarTools): ComputedRef<CameraOptionAction[]> {
  const viewerId = useViewerId();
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
