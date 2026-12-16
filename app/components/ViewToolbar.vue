<script setup lang="ts">
import { onKeyStroke, useResizeObserver, useScroll } from "@vueuse/core";
import ActionButton from "@ogw_front/components/ActionButton.vue";
import CameraManager from "@ogw_front/components/CameraManager.vue";
import CameraOrientation from "@ogw_front/components/CameraOrientation.vue";
import ClippingPlanes from "@ogw_front/components/ClippingPlanes.vue";
import ExplodeFilter from "@ogw_front/components/ExplodeFilter.vue";
import Ruler from "@ogw_front/components/Ruler.vue";
import Screenshot from "@ogw_front/components/Screenshot.vue";
import ShrinkFilter from "@ogw_front/components/ShrinkFilter.vue";
import ThresholdFilter from "@ogw_front/components/ThresholdFilter.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ZScaling from "@ogw_front/components/ZScaling.vue";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewToolbarOptions } from "@ogw_front/composables/view_toolbar_options";
import { useViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

interface Props {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<Props>();

const hybridViewerStore = useHybridViewerStore(viewerId);
const tools = useViewToolbarTools(viewerId);
const {
  showScreenshot,
  showCameraManager,
  showCameraOrientation,
  showZScaling,
  showClippingPlanes,
  showShrinkFilter,
  showExplodeFilter,
  showThresholdFilter,
  showRuler,
} = tools;
const zScale = ref(hybridViewerStore.zScale);
const openSubMenus = ref<Record<string, boolean>>({});
const camera_options = useViewToolbarOptions(viewerId, tools);
// The toolbar scrolls without a scrollbar when the viewer is too short: its cut edges fade instead
const toolbar = useTemplateRef<{ $el: HTMLElement }>("toolbar");
const { arrivedState, measure } = useScroll(() => toolbar.value?.$el);
// A viewer that shrinks cuts its tools without any scroll: the edges are measured again on each resize
useResizeObserver(() => toolbar.value?.$el, measure);
const SCROLL_SHARE = 0.7;

// An arrow over a faded edge scrolls most of a visible height towards it
function scrollTools(direction: 1 | -1): void {
  const element = toolbar.value?.$el;
  if (element) {
    element.scrollBy({ top: direction * element.clientHeight * SCROLL_SHARE, behavior: "smooth" });
  }
}

watch(
  () => hybridViewerStore.zScale,
  (newVal) => {
    zScale.value = newVal;
  },
);

async function handleZScalingClose(): Promise<void> {
  await hybridViewerStore.setZScaling(zScale.value);
  showZScaling.value = false;
}

onKeyStroke("Escape", () => {
  const openMenuKeys = Object.keys(openSubMenus.value).filter((key) => openSubMenus.value[key]);
  for (const key of openMenuKeys) {
    openSubMenus.value[key] = false;
  }
});
</script>

<template>
  <div :class="$style.floatToolbar" @wheel.stop>
    <v-btn
      v-if="!arrivedState.top"
      :class="[$style.scrollArrow, $style.scrollArrowTop]"
      icon
      size="x-small"
      variant="elevated"
      density="compact"
      aria-label="Previous tools"
      data-testid="toolbarScrollUp"
      @click="scrollTools(-1)"
    >
      <v-icon icon="ph-caret-up" size="12" />
    </v-btn>
    <v-container
      ref="toolbar"
      :class="[
        $style.tools,
        'pa-0',
        'view-toolbar',
        { [$style.fadeTop]: !arrivedState.top, [$style.fadeBottom]: !arrivedState.bottom },
      ]"
      width="auto"
    >
      <v-row v-for="camera_option in camera_options" :key="camera_option.testId" density="compact">
        <v-col>
          <v-menu
            v-if="camera_option.menu && !camera_option.action"
            v-model="openSubMenus[camera_option.testId]"
            location="start"
            :close-on-content-click="false"
          >
            <template #activator="{ props }">
              <ActionButton
                v-bind="props"
                :data-testid="camera_option.testId"
                :icon="camera_option.icon"
                :tooltip="camera_option.tooltip ?? ''"
                :color="camera_option.color"
                :icon-size="camera_option.iconSize"
                tooltip-location="left"
              />
            </template>
            <v-card class="pa-1 mr-2" elevation="4" rounded="pill">
              <v-row density="compact">
                <v-col v-for="item in camera_option.menu" :key="item.title">
                  <ActionButton
                    :data-testid="item.testId"
                    :icon="item.icon"
                    :tooltip="item.title ?? ''"
                    :color="
                      hybridViewerStore.is_hover_highlight &&
                      hybridViewerStore.hover_highlight_field_type ===
                        item.title?.toUpperCase().slice(0, -1)
                        ? 'primary'
                        : undefined
                    "
                    tooltip-location="top"
                    @click="item.action?.()"
                  />
                </v-col>
              </v-row>
            </v-card>
          </v-menu>
          <ActionButton
            v-else
            :data-testid="camera_option.testId"
            :icon="camera_option.icon"
            :tooltip="camera_option.tooltip ?? ''"
            :color="camera_option.color"
            :icon-size="camera_option.iconSize"
            tooltip-location="left"
            @click.stop="camera_option.action?.()"
          />
        </v-col>
      </v-row>
    </v-container>
    <v-btn
      v-if="!arrivedState.bottom"
      :class="[$style.scrollArrow, $style.scrollArrowBottom]"
      icon
      size="x-small"
      variant="elevated"
      density="compact"
      aria-label="Next tools"
      data-testid="toolbarScrollDown"
      @click="scrollTools(1)"
    >
      <v-icon icon="ph-caret-down" size="12" />
    </v-btn>
  </div>
  <CameraOrientation
    v-model:show="showCameraOrientation"
    :viewer-id="viewerId"
    panel
    @select="hybridViewerStore.setCameraOrientation"
    @opposite="hybridViewerStore.flipView"
  />
  <Screenshot
    v-model="showScreenshot"
    :viewer-id="viewerId"
    :escapeFunction="() => (showScreenshot = false)"
  />
  <CameraManager
    :viewer-id="viewerId"
    :showDialog="showCameraManager"
    @close="showCameraManager = false"
  />
  <ZScaling
    v-model:show="showZScaling"
    v-model="zScale"
    :width="260"
    :escapeFunction="handleZScalingClose"
    @apply="handleZScalingClose"
  />
  <ClippingPlanes
    v-model:show="showClippingPlanes"
    :viewer-id="viewerId"
    :escapeFunction="() => (showClippingPlanes = false)"
  />
  <ShrinkFilter
    v-model:show="showShrinkFilter"
    :viewer-id="viewerId"
    :escapeFunction="() => (showShrinkFilter = false)"
  />
  <ExplodeFilter
    v-model:show="showExplodeFilter"
    :viewer-id="viewerId"
    :escapeFunction="() => (showExplodeFilter = false)"
  />
  <ThresholdFilter
    v-model:show="showThresholdFilter"
    :viewer-id="viewerId"
    :escapeFunction="() => (showThresholdFilter = false)"
  />
  <Ruler
    v-model:show="showRuler"
    :viewer-id="viewerId"
    :escapeFunction="() => (showRuler = false)"
  />
</template>

<style module>
/* Above the orientation overlay (Viewer/OrientationOverlay.vue, z-index 1), which comes later in the viewer; it
   Scrolls when the viewer is too short for every tool */
.floatToolbar {
  position: absolute;
  z-index: 2;
  right: 20px;
  top: 20px;
  max-height: calc(100% - 40px);
  display: flex;
  flex-direction: column;
}
.tools {
  flex: 1 1 auto;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
  background-color: rgba(0, 0, 0, 0);
}
.tools::-webkit-scrollbar {
  display: none;
}
.fadeTop {
  mask-image: linear-gradient(to bottom, transparent, black 32px);
}
.fadeBottom {
  mask-image: linear-gradient(to top, transparent, black 32px);
}
.fadeTop.fadeBottom {
  mask-image: linear-gradient(
    to bottom,
    transparent,
    black 32px,
    black calc(100% - 32px),
    transparent
  );
}
/* Over the faded edges, centred on the tools: a small button like the tools, so it reads on any background */
.scrollArrow {
  position: absolute;
  z-index: 1;
  left: 50%;
  transform: translateX(-50%);
  width: 20px !important;
  height: 14px !important;
  border-radius: 999px;
  opacity: 0.85;
  transition: opacity 0.15s;
}
.scrollArrow:hover {
  opacity: 1;
}
.scrollArrowTop {
  top: 0;
}
.scrollArrowBottom {
  bottom: 0;
}
</style>
