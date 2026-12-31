import {
  type CameraOptionAction,
  controlOptions,
  filterOptions,
  panelOptions,
  rulerOption,
} from "@ogw_front/composables/view_toolbar_tool_options";
import type { Title } from "@ogw_front/types/ui";
import type { ViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

type HybridViewerStore = ReturnType<typeof useHybridViewerStore>;

// The map of a chosen area is only drawn by the viewer: a scene without data has nothing else to frame
function resetView(viewerId: ViewerId): void {
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { mapArea } = useCrsStore();
  if (mapArea !== undefined && Object.keys(hybridViewerStore.hybridDb).length === 0) {
    focusCameraOnMap(viewerId, mapArea.bounds);
  } else {
    hybridViewerStore.resetCamera();
  }
}

function pickingOptions(
  viewerId: ViewerId,
  hybridViewerStore: HybridViewerStore,
  tools: ViewToolbarTools,
): CameraOptionAction[] {
  return [
    {
      testId: "resetCameraButton",
      feature: "viewerTools.resetCamera",
      icon: "ph-cube-focus",
      action: (): void => {
        resetView(viewerId);
      },
    },
    {
      testId: "centerOnClickButton",
      feature: "viewerTools.centerOnClick",
      icon: "ph-crosshair-simple",
      color: hybridViewerStore.is_picking ? "primary" : undefined,
      pressed: tools.is_picking.value,
      action: (): void => {
        tools.toggleTool(tools.is_picking);
      },
    },
    {
      testId: "zoomToBoxButton",
      feature: "viewerTools.zoomToBox",
      icon: "ph-magnifying-glass-plus",
      color: hybridViewerStore.is_zoom_box_active ? "primary" : undefined,
      pressed: tools.is_zoom_box_active.value,
      action: (): void => {
        tools.toggleTool(tools.is_zoom_box_active);
      },
    },
  ];
}

// Its button only opens the choice between the cells and the points
function hoverHighlightOption(
  hybridViewerStore: HybridViewerStore,
  tools: ViewToolbarTools,
  title: Title,
): CameraOptionAction {
  const highlighted = hybridViewerStore.is_hover_highlight
    ? hybridViewerStore.hover_highlight_field_type
    : undefined;
  return {
    testId: "highlightOnHoverButton",
    icon: "ph-cursor-click",
    title,
    opens: "highlight",
    color: highlighted ? "primary" : undefined,
    action: highlighted ? tools.stopHoverHighlight : undefined,
    menu: [
      {
        testId: "highlightOnHoverCellsButton",
        feature: "highlight.cells",
        icon: "ph-selection-all",
        color: highlighted === "CELL" ? "primary" : undefined,
        pressed: highlighted === "CELL",
        action: (): void => {
          tools.toggleHoverHighlight("CELL");
        },
      },
      {
        testId: "highlightOnHoverPointsButton",
        feature: "highlight.points",
        icon: "ph-selection",
        color: highlighted === "POINT" ? "primary" : undefined,
        pressed: highlighted === "POINT",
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
    feature: "viewerTools.gridScale",
    icon: "ph-grid-four",
    color: hybridViewerStore.gridScale ? "primary" : undefined,
    pressed: hybridViewerStore.gridScale,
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
  const { $i18n } = useNuxtApp();

  return computed<CameraOptionAction[]>(() => [
    ...pickingOptions(viewerId, hybridViewerStore, tools),
    hoverHighlightOption(hybridViewerStore, tools, $i18n.t("viewToolbar.highlight")),
    ...panelOptions(tools),
    gridScaleOption(hybridViewerStore),
    ...controlOptions(tools),
    ...filterOptions(tools),
    rulerOption(tools),
  ]);
}

export { useViewToolbarOptions };
