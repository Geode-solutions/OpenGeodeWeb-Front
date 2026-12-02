<script setup lang="ts">
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import SceneOverlay from "@ogw_front/components/Scene/SceneOverlay.vue";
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
    class="scene-view d-flex flex-column"
    :data-viewer-id="viewerId"
    data-testid="sceneView"
    @pointerdown.capture="viewersStore.setLastUsed(viewerId)"
  >
    <div class="scene-body">
      <HybridRenderingView>
        <template #ui>
          <slot name="ui" :viewer-id="viewerId"></slot>
        </template>
      </HybridRenderingView>
      <SceneOverlay />
    </div>
  </div>
</template>

<style scoped>
.scene-view {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
.scene-view:hover :deep(.scene-overlay-actions) {
  opacity: 1;
}
.scene-body {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}
</style>
