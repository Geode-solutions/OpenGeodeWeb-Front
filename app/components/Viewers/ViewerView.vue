<script setup lang="ts">
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import ViewerOverlay from "@ogw_front/components/Viewers/ViewerOverlay.vue";
import { provideViewerId } from "@ogw_front/composables/viewer_id";

interface Props {
  viewerId: ViewerId;
}

const { viewerId } = defineProps<Props>();

const viewersStore = useViewersStore();
provideViewerId(viewerId);
</script>

<template>
  <div
    class="viewer-view d-flex flex-column"
    :data-viewer-id="viewerId"
    data-testid="viewerView"
    @pointerdown.capture="viewersStore.setLastUsed(viewerId)"
  >
    <div class="viewer-body">
      <HybridRenderingView>
        <template #ui>
          <slot name="ui" :viewer-id="viewerId"></slot>
        </template>
      </HybridRenderingView>
      <ViewerOverlay />
    </div>
  </div>
</template>

<style scoped>
/* Rounded like the app's containers, see --ogw-viewer-radius: the remote image and the canvas are clipped */
.viewer-view {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: var(--ogw-viewer-border, none);
  border-radius: var(--ogw-viewer-radius, 8px);
}
.viewer-view:hover :deep(.viewer-overlay-actions) {
  opacity: 1;
}
.viewer-body {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}
</style>
