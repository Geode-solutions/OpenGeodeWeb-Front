<script setup lang="ts">
import { MAX_SCENES, type SceneMode } from "@ogw_internal/stores/scenes/types";
import SceneAddMenu from "@ogw_front/components/Scene/SceneAddMenu.vue";
import { computed } from "vue";
import { linkedScenes } from "@ogw_internal/stores/scenes/links";
import { useSceneId } from "@ogw_front/composables/scene_id";
import { useScenesStore } from "@ogw_front/stores/scenes";

const scenesStore = useScenesStore();
const sceneId = useSceneId();

const scene = computed(() => scenesStore.scenes.find((record) => record.id === sceneId));
// The name tells the scenes apart, so it only shows next to another scene
const hasOtherScenes = computed(() => scenesStore.scenes.length > 1);
const isFull = computed(() => scenesStore.scenes.length >= MAX_SCENES);
// The other scenes of the group this scene is linked to
const linkedNames = computed(() =>
  linkedScenes(scenesStore.links, sceneId, "camera").map(
    (linkedId) => scenesStore.scenes.find((record) => record.id === linkedId)?.name ?? linkedId,
  ),
);
const isLinked = computed(() => linkedNames.value.length > 0);

// A duplicate copies the scene the menu was opened from
async function addScene(mode: SceneMode): Promise<void> {
  await scenesStore.createScene(mode, sceneId);
}
</script>

<template>
  <div class="scene-overlay d-flex align-center" data-testid="sceneOverlay">
    <v-chip
      v-if="hasOtherScenes"
      class="scene-overlay-name"
      size="small"
      variant="elevated"
      data-testid="sceneName"
    >
      {{ scene?.name }}
      <v-tooltip v-if="isLinked" location="bottom">
        <template #activator="{ props: tooltipProps }">
          <v-icon v-bind="tooltipProps" end icon="ph-link" size="small" data-testid="sceneLink" />
        </template>
        {{ linkedNames.join(", ") }} · camera + content
      </v-tooltip>
    </v-chip>
    <!-- The actions show when the pointer is over the scene, see SceneView -->
    <div class="scene-overlay-actions d-flex align-center ml-1 rounded-pill">
      <SceneAddMenu :disabled="isFull" @select="addScene" />
      <v-menu v-if="isLinked">
        <template #activator="{ props: menuProps }">
          <v-btn
            v-bind="menuProps"
            icon="ph-dots-three-vertical"
            size="x-small"
            variant="text"
            data-testid="sceneMenu"
          />
        </template>
        <v-list density="compact">
          <v-list-item
            title="Unlink"
            data-testid="sceneUnlink"
            @click="scenesStore.unlink(sceneId)"
          />
        </v-list>
      </v-menu>
      <v-btn
        v-if="hasOtherScenes"
        icon="ph-x"
        size="x-small"
        variant="text"
        data-testid="sceneClose"
        @click="scenesStore.closeScene(sceneId)"
      />
    </div>
  </div>
</template>

<style scoped>
/* At the top center of the scene; a narrow scene moves it next to the view toolbar,
   clear of the tree view on the left */
.scene-overlay {
  position: absolute;
  top: 22px;
  left: 50%;
  z-index: 5;
  transform: translateX(-50%);
}
@container scene-body (max-width: 900px) {
  .scene-overlay {
    right: 68px;
    left: auto;
    transform: none;
  }
}
.scene-overlay-name {
  opacity: 0.8;
}
.scene-overlay-actions {
  background: rgb(var(--v-theme-surface));
  opacity: 0;
  transition: opacity 0.15s;
}
.scene-overlay:has(:focus-visible) .scene-overlay-actions {
  opacity: 1;
}
</style>
