<script setup lang="ts">
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useAdaptiveStyles } from "@ogw_front/composables/use_adaptive_styles";
import { useMenuStore } from "@ogw_front/stores/menu";

// Props of the button at the center of the context menu
interface ContextMenuCenterButtonProps {
  viewerId: ViewerId;
  isOverTreeview: boolean;
  isOverToolbar?: boolean;
}
const {
  viewerId,
  isOverTreeview,
  isOverToolbar = false,
} = defineProps<ContextMenuCenterButtonProps>();

// Events of the button at the center of the context menu
interface ContextMenuCenterButtonEmits {
  drag: [event: MouseEvent];
  click: [event: MouseEvent];
}
const emit = defineEmits<ContextMenuCenterButtonEmits>();

const ADAPTIVE_BLUR_VAL = "15px";
const ADAPTIVE_OPACITY_VAL = 0.85;
const ADAPTIVE_BRIGHTNESS_VAL = 1.15;
const dragThreshold = 3;

const menuStore = useMenuStore();

const centerButtonCoords = computed(() => {
  const size = 52;
  return {
    x: menuStore.containerLeft + menuStore.menuX - size / 2,
    y: menuStore.containerTop + menuStore.menuY - size / 2,
    width: size,
    height: size,
  };
});

const { adaptiveStyles } = useAdaptiveStyles(viewerId, centerButtonCoords, {
  minOpacity: 0.35,
  maxOpacity: 1,
});

const computedItemStyles = computed(() => {
  if (isOverTreeview || isOverToolbar) {
    return {
      "--adaptive-blur": ADAPTIVE_BLUR_VAL,
      "--adaptive-opacity": ADAPTIVE_OPACITY_VAL,
      "--adaptive-brightness": ADAPTIVE_BRIGHTNESS_VAL,
    };
  }
  return adaptiveStyles.value;
});

let dragMoved = false;
let dragStartClientX = 0;
let dragStartClientY = 0;

function onMouseDown(event: MouseEvent): void {
  dragMoved = false;
  dragStartClientX = event.clientX;
  dragStartClientY = event.clientY;
  emit("drag", event);
}

function onMouseUp(event: MouseEvent): void {
  const deltaX = event.clientX - dragStartClientX;
  const deltaY = event.clientY - dragStartClientY;
  if (Math.hypot(deltaX, deltaY) > dragThreshold) {
    dragMoved = true;
  }
}

function onCenterClick(event: MouseEvent): void {
  event.stopPropagation();
  if (!dragMoved) {
    emit("click", event);
  }
}
</script>

<template>
  <v-btn
    data-testid="circularMenuCenterButton"
    icon
    variant="outlined"
    class="central-selector-btn elevation-6"
    style="width: 52px; height: 52px"
    z-index="1"
    :style="computedItemStyles"
    @mousedown="onMouseDown"
    @mouseup="onMouseUp"
    @click.stop="onCenterClick"
  >
    <v-icon icon="ph-info" size="28" color="primary" style="pointer-events: none" />
  </v-btn>
</template>

<style scoped>
.central-selector-btn {
  background: transparent !important;
  border: 2px solid rgba(var(--v-theme-primary), 0.35) !important;
  position: relative;
  overflow: hidden;
  transition: all 0.2s ease;
}

.central-selector-btn::before {
  content: "";
  position: absolute;
  inset: 0;
  background: rgba(
    var(--v-theme-surface),
    max(var(--adaptive-opacity), var(--ogw-viewer-glass-min-opacity, 0))
  );
  backdrop-filter: blur(var(--adaptive-blur)) brightness(var(--adaptive-brightness));
  -webkit-backdrop-filter: blur(var(--adaptive-blur)) brightness(var(--adaptive-brightness));
  z-index: 0;
  pointer-events: none;
  border-radius: inherit;
  transition:
    background-color 0.2s ease,
    backdrop-filter 0.2s ease;
}

.central-selector-btn:hover {
  transform: scale(1.08);
  border-color: rgba(var(--v-theme-primary), 0.85) !important;
}

.central-selector-btn:hover::before {
  background: rgba(
    var(--v-theme-surface),
    calc(max(var(--adaptive-opacity, 0.15), var(--ogw-viewer-glass-min-opacity, 0)) + 0.15)
  );
}
</style>
