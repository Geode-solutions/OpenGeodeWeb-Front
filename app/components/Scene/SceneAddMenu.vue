<script setup lang="ts">
import { MAX_SCENES, type SceneMode } from "@ogw_internal/stores/scenes/types";
import ActionButton from "@ogw_front/components/ActionButton.vue";
import { computed } from "vue";
import { useSceneId } from "@ogw_front/composables/scene_id";
import { useScenesStore } from "@ogw_front/stores/scenes";

const scenesStore = useScenesStore();
const sceneId = useSceneId();
const isFull = computed(() => scenesStore.scenes.length >= MAX_SCENES);

const items: { mode: SceneMode; title: string }[] = [
  { mode: "empty", title: "Empty" },
  { mode: "duplicate", title: "Duplicate" },
  { mode: "duplicate_linked", title: "Duplicate and link" },
];

// A duplicate copies the scene of the toolbar the menu was opened from
async function addScene(mode: SceneMode): Promise<void> {
  await scenesStore.createScene(mode, sceneId);
}
</script>

<template>
  <v-menu location="start" :disabled="isFull">
    <template #activator="{ props: menuProps }">
      <ActionButton
        v-bind="menuProps"
        icon="ph-plus"
        :tooltip="isFull ? `At most ${MAX_SCENES} scenes` : 'Add a scene'"
        tooltip-location="left"
        :disabled="isFull"
        data-testid="sceneAdd"
      />
    </template>
    <v-list density="compact">
      <v-list-item
        v-for="item in items"
        :key="item.mode"
        :title="item.title"
        :data-testid="`sceneAdd_${item.mode}`"
        @click="addScene(item.mode)"
      />
    </v-list>
  </v-menu>
</template>
