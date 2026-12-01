<script setup lang="ts">
import { type SceneId, useScenesStore } from "@ogw_front/stores/scenes";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import SceneOverlay from "@ogw_front/components/Scene/SceneOverlay.vue";
import { provideSceneId } from "@ogw_front/composables/scene_id";

interface Props {
  sceneId: SceneId;
}

const { sceneId } = defineProps<Props>();

const scenesStore = useScenesStore();
provideSceneId(sceneId);
</script>

<template>
  <div
    class="scene-view d-flex flex-column"
    :data-scene-id="sceneId"
    data-testid="sceneView"
    @pointerdown.capture="scenesStore.setLastUsed(sceneId)"
  >
    <div class="scene-body">
      <HybridRenderingView>
        <template #ui>
          <slot name="ui" :scene-id="sceneId"></slot>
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
  container: scene-body / inline-size;
  flex: 1 1 0;
  min-height: 0;
}
</style>
