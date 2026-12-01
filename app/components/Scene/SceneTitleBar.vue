<script setup lang="ts">
import { computed } from "vue";
import { linkedScenes } from "@ogw_internal/stores/scenes/links";
import { useSceneId } from "@ogw_front/composables/scene_id";
import { useScenesStore } from "@ogw_front/stores/scenes";

const scenesStore = useScenesStore();
const sceneId = useSceneId();

const scene = computed(() => scenesStore.scenes.find((record) => record.id === sceneId));
const canClose = computed(() => scenesStore.scenes.length > 1);
// The other scenes of the group this scene is linked to
const linkedNames = computed(() =>
  linkedScenes(scenesStore.links, sceneId, "camera").map(
    (linkedId) => scenesStore.scenes.find((record) => record.id === linkedId)?.name ?? linkedId,
  ),
);
const isLinked = computed(() => linkedNames.value.length > 0);
</script>

<template>
  <div class="scene-title-bar d-flex align-center px-2" data-testid="sceneTitleBar">
    <span class="text-body-2 font-weight-medium" data-testid="sceneName">{{ scene?.name }}</span>
    <v-chip v-if="isLinked" class="ml-2" size="x-small" data-testid="sceneLink">
      <v-icon start icon="ph-link" size="small" />
      {{ linkedNames.join(", ") }} · camera + content
    </v-chip>
    <v-spacer />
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
      v-if="canClose"
      icon="ph-x"
      size="x-small"
      variant="text"
      data-testid="sceneClose"
      @click="scenesStore.closeScene(sceneId)"
    />
  </div>
</template>

<style scoped>
.scene-title-bar {
  height: 32px;
  flex: none;
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
