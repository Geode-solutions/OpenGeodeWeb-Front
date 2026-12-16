<script setup lang="ts">
import ColormapQuickPicker from "@ogw_front/components/Viewer/Options/ColormapQuickPicker.vue";
import HybridViewerTooltip from "@ogw_front/components/HybridViewerTooltip.vue";
import type { Milliseconds } from "@ogw_front/types/time";
import OrientationOverlay from "@ogw_front/components/Viewer/OrientationOverlay.vue";
import ViewToolbar from "@ogw_front/components/ViewToolbar.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ZoomBoxOverlay from "@ogw_front/components/ZoomBoxOverlay.vue";

import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useQuickColormap } from "@ogw_front/composables/use_quick_colormap";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

interface Props {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<Props>();

const DEFAULT_ELEMENT_HEIGHT = 100;

interface Emits {
  click: [event: PointerEvent];
}
const emit = defineEmits<Emits>();

const container = useTemplateRef("viewer");
const hybridViewerStore = useHybridViewerStore(viewerId);
const viewerStore = useViewerStore();
const menuStore = useMenuStore();
const dataStore = useDataStore();
const viewersStore = useViewersStore();

const { width: elementWidth, height: elementHeight } = useElementSize(container);
const { width: windowWidth, height: windowHeight } = useWindowSize();

// The first change is applied at once, as a panel that shrinks because a viewer was added must not keep the
// Render of its old size while waiting: the changes that follow (a separator dragged) are applied at the end
function leadingDebounce(func: () => void, wait: Milliseconds): () => void {
  let timeout: ReturnType<typeof setTimeout> | undefined = undefined;
  let pending = false;
  function release(): void {
    timeout = undefined;
    if (pending) {
      pending = false;
      func();
      timeout = setTimeout(release, wait);
    }
  }
  return function executedFunction(): void {
    if (timeout === undefined) {
      func();
      timeout = setTimeout(release, wait);
      return;
    }
    pending = true;
  };
}

// Reads the size when it is applied: the render window of this viewer follows its own panel
const debouncedResize = leadingDebounce(() => {
  void hybridViewerStore.resize(elementWidth.value, elementHeight.value);
}, DEFAULT_ELEMENT_HEIGHT);

// A viewer added or closed resizes the others: each one is hidden until the image of its new size comes, as its
// Old image is stretched to the new size meanwhile. A separator dragged shows the view as it goes
let viewersCount = viewersStore.viewers.length;
watch([elementWidth, elementHeight, windowWidth, windowHeight], (value) => {
  if (viewersStore.viewers.length !== viewersCount) {
    viewersCount = viewersStore.viewers.length;
    hybridViewerStore.prepareUntilResized();
  }
  debouncedResize();
});

onMounted(async () => {
  if (import.meta.client) {
    await hybridViewerStore.initHybridViewer();
    await nextTick();
    // UseTemplateRef's inferred type is broader than the { $el: HTMLElement } shape
    // SetContainer expects; this element is only ever a component instance with $el
    // (see the `containerEl.$el` usages below).
    hybridViewerStore.setContainer(container as never);
    debouncedResize();
  }
});

const { pickColormap, quickColormap } = useQuickColormap(viewerId);

async function handleClick(event: PointerEvent): Promise<void> {
  const { offsetX, offsetY, clientX, clientY } = event;
  // Only ever fired from the pointerup handler bound to this same element.
  const containerEl = container.value;
  if (!containerEl) {
    return;
  }

  if (hybridViewerStore.is_ruler_active) {
    const rect = containerEl.$el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = elementHeight.value - (event.clientY - rect.top);
    await hybridViewerStore.handleRulerClick(x, y);
    return;
  }

  if (viewerStore.picking_mode) {
    const rect = containerEl.$el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = elementHeight.value - (event.clientY - rect.top);
    await viewerStore.set_picked_point(viewerId, x, y);
    return;
  }

  const picked = await pickColormap(offsetX, offsetY, clientX, clientY);
  if (picked) {
    return;
  }

  emit("click", event);
}
</script>

<template>
  <ClientOnly>
    <div
      data-testid="hybridViewer"
      :data-pending-refines="hybridViewerStore.pendingRefines"
      class="fill-height"
      style="position: relative; height: 100%"
    >
      <ColormapQuickPicker
        :key="quickColormap.data_id"
        v-model:show="quickColormap.show"
        :viewer-id="viewerId"
        :x="quickColormap.x"
        :y="quickColormap.y"
        :data-id="quickColormap.data_id"
        :block-ids="quickColormap.block_ids"
      />
      <ZoomBoxOverlay v-if="hybridViewerStore.is_zoom_box_active" :viewer-id="viewerId" />
      <ViewToolbar :viewer-id="viewerId" />
      <OrientationOverlay :viewer-id="viewerId" />
      <slot name="ui"></slot>
      <HybridViewerTooltip
        :viewer-id="viewerId"
        :container-width="elementWidth"
        :container-height="elementHeight"
      />
      <v-col
        class="pa-0"
        ref="viewer"
        :class="{ 'picking-cursor': viewerStore.picking_mode }"
        style="height: 100%; overflow: hidden; position: relative; z-index: 0"
        @pointerup.capture="handleClick"
      />
    </div>
  </ClientOnly>
</template>

<style>
[data-testid="hybridViewer"] img {
  pointer-events: none !important;
}
</style>

<style scoped>
.picking-cursor {
  cursor: crosshair !important;
}
</style>
