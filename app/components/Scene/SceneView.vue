<script setup lang="ts">
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import SceneTitleBar from "@ogw_front/components/Scene/SceneTitleBar.vue";
import type { SceneId } from "@ogw_front/stores/scenes";
import { provideSceneId } from "@ogw_front/composables/scene_id";
import { useScenesStore } from "@ogw_front/stores/scenes";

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
    <SceneTitleBar />
    <div class="scene-body">
      <HybridRenderingView>
        <template #ui>
          <slot name="ui" :scene-id="sceneId"></slot>
        </template>
      </HybridRenderingView>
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
.scene-body {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}
</style>
