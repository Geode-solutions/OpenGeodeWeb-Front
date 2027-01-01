<script setup lang="ts">
import type { Count, Pixels } from "@ogw_front/types/ui";
import CenterButton from "@ogw_front/components/Viewer/ContextMenu/CenterButton.vue";
import CircularItems from "@ogw_front/components/Viewer/ContextMenu/CircularItems.vue";
import type { Component } from "vue";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import InfoCard from "@ogw_front/components/Viewer/ContextMenu/InfoCard.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getMenuItems } from "@ogw_front/stores/menu_helpers/menus_data";
import { provideBatchGroup } from "@ogw_front/composables/batch_style";
import { useEventListener } from "@vueuse/core";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// A position of the context menu in its container, in pixels
interface ContextMenuPosition {
  x: Coordinate;
  y: Coordinate;
}

interface Props {
  viewerId: ViewerId;
  id: DataId;
  x: Coordinate;
  y: Coordinate;
  containerWidth: Pixels;
  containerHeight: Pixels;
}
const { viewerId, id, x, y, containerWidth, containerHeight } = defineProps<Props>();

const MARGIN_OFFSET = 40;
const CLOSE_DELAY = 100;
const TREEVIEW_MARGIN_LEFT = 10;
const TREEVIEW_ICON_WIDTH = 48;
const TREEVIEW_MARGIN_RIGHT = 20;
const CENTER_BUTTON_SIZE = 52;
const CENTER_BUTTON_HALF_SIZE = 26;

const menuStore = useMenuStore();
const treeviewStore = useTreeviewStore(viewerId);

const meta_data = computed(() => menuStore.current_meta_data || {});
const isSceneMenu = computed(() => meta_data.value.viewer_object_type === "scene");
// The online data are no project data: there is nothing to tell about them
const hasInfoCard = computed(
  () => !["scene", "basemap", "topography"].includes(meta_data.value.viewer_object_type ?? ""),
);
provideBatchGroup(() => meta_data.value.targetIds ?? []);

const show_menu = ref<boolean>(true);
const showName = ref<boolean>(false);
const isDragging = ref<boolean>(false);
const dragStartX = ref<Coordinate>(0);
const dragStartY = ref<Coordinate>(0);
const menuX = ref<Coordinate>(x);
const menuY = ref<Coordinate>(y);

function clampPosition(posX: Coordinate, posY: Coordinate): ContextMenuPosition {
  const margin = menuStore.menuRadius + MARGIN_OFFSET;
  return {
    x: Math.min(Math.max(posX, margin), containerWidth - margin),
    y: Math.min(Math.max(posY, margin), containerHeight - margin),
  };
}

function startDrag(event: MouseEvent): void {
  isDragging.value = true;
  dragStartX.value = event.clientX - menuX.value;
  dragStartY.value = event.clientY - menuY.value;
}

function handleDrag(event: MouseEvent): void {
  const { x: clampedX, y: clampedY } = clampPosition(
    event.clientX - dragStartX.value,
    event.clientY - dragStartY.value,
  );
  menuX.value = clampedX;
  menuY.value = clampedY;
  menuStore.setMenuPosition(clampedX, clampedY);
}

function stopDrag(event: MouseEvent): void {
  isDragging.value = false;
  event.stopPropagation();
  menuStore.setMenuPosition(menuX.value, menuY.value);
}

watch(show_menu, (newVal) => {
  if (!newVal) {
    menuStore.closeMenu();
  }
});

watch(
  () => [x, y, containerWidth, containerHeight] as const,
  ([newX, newY]) => {
    const { x: clampedX, y: clampedY } = clampPosition(newX, newY);
    menuX.value = clampedX;
    menuY.value = clampedY;
    menuStore.setMenuPosition(clampedX, clampedY);
  },
  { immediate: true },
);

useEventListener(
  globalThis,
  "mousemove",
  (event: MouseEvent) => {
    if (!isDragging.value) {
      return;
    }
    handleDrag(event);
  },
  { passive: true },
);

useEventListener(globalThis, "mouseup", (event: MouseEvent) => {
  if (!isDragging.value) {
    return;
  }
  stopDrag(event);
});

const menu_items = shallowRef<Component[]>([]);
watch(
  () => [meta_data.value.viewer_object_type, meta_data.value.geode_object_type] as const,
  ([viewer_object_type, geode_object_type]) => {
    menu_items.value = getMenuItems(viewer_object_type, geode_object_type);
  },
  { immediate: true },
);

const menuItemCount = computed<Count>(() => menu_items.value.length);

const isOverTreeview = computed<boolean>(() => {
  const hasAdditional = treeviewStore.opened_views.some((view) => view.id !== "main");
  const hasMain = treeviewStore.opened_views.some((view) => view.id === "main");
  const firstColWidth = hasMain ? treeviewStore.panelWidth : 0;
  const secondColWidth = hasAdditional ? treeviewStore.additionalPanelWidth : 0;
  const treeviewWidth =
    TREEVIEW_MARGIN_LEFT +
    TREEVIEW_ICON_WIDTH +
    firstColWidth +
    secondColWidth +
    TREEVIEW_MARGIN_RIGHT;
  return menuX.value < treeviewWidth;
});

const isOverToolbar = computed<boolean>(() => {
  const toolbarEl = document.querySelector(`[data-viewer-id="${viewerId}"] .view-toolbar`);
  if (!toolbarEl) {
    return false;
  }
  const rect = toolbarEl.getBoundingClientRect();
  const btnX = menuStore.containerLeft + menuX.value - CENTER_BUTTON_HALF_SIZE;
  const btnY = menuStore.containerTop + menuY.value - CENTER_BUTTON_HALF_SIZE;
  const btnWidth = CENTER_BUTTON_SIZE;
  const btnHeight = CENTER_BUTTON_SIZE;
  return (
    btnX < rect.right &&
    btnX + btnWidth > rect.left &&
    btnY < rect.bottom &&
    btnY + btnHeight > rect.top
  );
});

function getMenuStyle(): Record<string, string> {
  return {
    position: "fixed" as const,
    left: `${menuStore.containerLeft + menuX.value - menuStore.menuRadius}px`,
    top: `${menuStore.containerTop + menuY.value - menuStore.menuRadius}px`,
  };
}

function toggleShowName(): void {
  showName.value = !showName.value;
}
</script>

<template>
  <v-menu
    v-model="show_menu"
    content-class="circular-menu-container"
    :style="getMenuStyle()"
    :close-on-content-click="false"
    :close-delay="CLOSE_DELAY"
    :overlay="false"
  >
    <div class="circular-menu-drag-handle" @mousedown.stop="startDrag">
      <div
        class="circular-menu-items"
        :style="{ width: `${menuStore.menuRadius * 2}px`, height: `${menuStore.menuRadius * 2}px` }"
      >
        <CircularItems
          :viewer-id="viewerId"
          :menu-items="menu_items"
          :data-id="id"
          :menu-item-count="menuItemCount"
        />

        <CenterButton
          v-if="!isSceneMenu"
          :viewer-id="viewerId"
          :is-over-treeview="isOverTreeview"
          :is-over-toolbar="isOverToolbar"
          @drag="startDrag"
          @click="toggleShowName"
        />

        <InfoCard
          v-if="hasInfoCard"
          v-model:show="showName"
          :viewer-id="viewerId"
          :meta-data="meta_data"
        />
      </div>
    </div>
  </v-menu>
</template>

<style scoped>
:deep(.circular-menu-container) {
  overflow: visible !important;
  box-shadow: none !important;
  border: none !important;
  background: transparent !important;
  contain: none !important;
}

.circular-menu-drag-handle {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
}

.circular-menu-drag-handle:active {
  cursor: grabbing;
}

.circular-menu-items {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background-color: transparent;
  border: none;
}
</style>
