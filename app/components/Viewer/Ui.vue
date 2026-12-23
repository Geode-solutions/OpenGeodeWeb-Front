<script setup lang="ts">
import {
  type BlockIdResult,
  useOverlappingPicker,
} from "@ogw_front/composables/use_overlapping_picker";
import BasemapAttribution from "@ogw_front/components/BasemapAttribution.vue";
import type { Coordinate } from "@ogw_front/types/geometry";
import OverlappingObjectsPicker from "@ogw_front/components/Viewer/OverlappingObjectsPicker.vue";
import type { Pixels } from "@ogw_front/types/ui";
import ToolActiveChip from "@ogw_front/components/Viewer/ToolActiveChip.vue";
import type { TreeMenuPayload } from "@ogw_front/utils/treeview";
import ViewerContextMenu from "@ogw_front/components/Viewer/ContextMenu/ContextMenu.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerObjectTreeLayout from "@ogw_front/components/Viewer/ObjectTree/Layout.vue";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Props of the interface laid over the viewer
interface ViewerUiProps {
  viewerId: ViewerId;
  displayMenu: boolean;
  containerWidth: Pixels;
  containerHeight: Pixels;
}
const { viewerId, displayMenu, containerWidth, containerHeight } = defineProps<ViewerUiProps>();

// Events of the interface laid over the viewer
interface ViewerUiEmits {
  "show-menu": [payload: TreeMenuPayload];
}
const emit = defineEmits<ViewerUiEmits>();

const menuStore = useMenuStore();
const crsStore = useCrsStore();
const viewerStore = useViewerStore();
const hybridViewerStore = useHybridViewerStore(viewerId);
// The sharper map of the visible area follows the camera of this viewer. It is disposed with the viewer
useBasemapDetailStore(viewerId);

const hoverHighlightLabel = computed(
  () =>
    `Highlight active (${hybridViewerStore.hover_highlight_field_type === "CELL" ? "Cells" : "Points"})`,
);

function stopHoverHighlight(): void {
  hybridViewerStore.is_hover_highlight = false;
  hybridViewerStore.clearHoverHighlight();
}

onKeyStroke("Escape", (event) => {
  let consumed = false;
  if (viewerStore.picking_mode) {
    viewerStore.toggle_picking_mode(false);
    consumed = true;
  } else if (hybridViewerStore.is_picking) {
    hybridViewerStore.is_picking = false;
    consumed = true;
  } else if (hybridViewerStore.is_zoom_box_active) {
    hybridViewerStore.is_zoom_box_active = false;
    consumed = true;
  } else if (hybridViewerStore.is_ruler_active) {
    hybridViewerStore.deactivateRuler();
    consumed = true;
  } else if (hybridViewerStore.is_hover_highlight) {
    stopHoverHighlight();
    consumed = true;
  }
  if (consumed && event) {
    event.stopImmediatePropagation();
  }
});

const {
  displayIntermediate,
  intermediateItems,
  getIntermediateMenuStyle,
  selectIntermediateItem,
  handleIntermediateMenuUpdate,
  get_block_id: trigger_picker,
} = useOverlappingPicker(viewerId);

function get_block_id(x: Coordinate, y: Coordinate): Promise<BlockIdResult> {
  const instance = getCurrentInstance();
  const containerRect = instance?.proxy?.$el
    ?.closest?.('[data-testid="hybridViewer"]')
    ?.getBoundingClientRect() ||
    document
      .querySelector(`[data-viewer-id="${viewerId}"] [data-testid="hybridViewer"]`)
      ?.getBoundingClientRect() || {
      left: 0,
      top: 0,
    };

  return trigger_picker({
    x,
    y,
    containerWidth,
    containerHeight,
    containerRect,
  });
}

defineExpose({ get_block_id });
</script>

<template>
  <ViewerObjectTreeLayout
    :viewer-id="viewerId"
    :container-width="containerWidth"
    @show-menu="(args) => emit('show-menu', args)"
  />
  <ViewerContextMenu
    v-if="displayMenu && menuStore.current_viewer_id === viewerId"
    :viewer-id="viewerId"
    :id="menuStore.current_id ?? ''"
    :x="menuStore.menuX"
    :y="menuStore.menuY"
    :container-width="containerWidth"
    :container-height="containerHeight"
  />

  <BasemapAttribution :viewer-id="viewerId" />

  <OverlappingObjectsPicker
    :display-intermediate="displayIntermediate"
    :intermediate-items="intermediateItems"
    :menu-style="getIntermediateMenuStyle()"
    @select="selectIntermediateItem"
    @update:display-intermediate="handleIntermediateMenuUpdate"
  />

  <v-fade-transition group>
    <!-- A CRS alignment picks in its own viewer, the other tools in any viewer -->
    <ToolActiveChip
      v-if="
        viewerStore.picking_mode &&
        (crsStore.crsAlignViewerId === undefined || crsStore.crsAlignViewerId === viewerId)
      "
      key="picking"
      data-testid="pickingActiveChip"
      label="Picking active — click in the viewer"
      color="secondary"
      icon="ph-gps-fix"
      @close="viewerStore.toggle_picking_mode(false)"
    />
    <ToolActiveChip
      v-if="hybridViewerStore.is_hover_highlight"
      key="hoverHighlight"
      data-testid="hoverHighlightChip"
      :label="hoverHighlightLabel"
      color="primary"
      @close="stopHoverHighlight"
    />
    <ToolActiveChip
      v-if="hybridViewerStore.is_ruler_active"
      key="ruler"
      data-testid="rulerActiveChip"
      :label="`Ruler — click to set point ${hybridViewerStore.ruler_awaiting_point}`"
      color="secondary"
      icon="ph-ruler"
      @close="hybridViewerStore.clearRuler()"
    />
    <ToolActiveChip
      v-if="hybridViewerStore.is_zoom_box_active"
      key="zoomBox"
      data-testid="zoomBoxActiveChip"
      label="Zoom to box"
      color="primary"
      @close="hybridViewerStore.is_zoom_box_active = false"
    />
  </v-fade-transition>
</template>
