<script setup lang="ts">
import type { SceneMode } from "@ogw_internal/stores/scenes/types";

interface Props {
  disabled: boolean;
}

const { disabled } = defineProps<Props>();

const emit = defineEmits<{
  select: [mode: SceneMode];
}>();

const items: { mode: SceneMode; title: string }[] = [
  { mode: "empty", title: "Empty" },
  { mode: "duplicate", title: "Duplicate" },
  { mode: "duplicate_linked", title: "Duplicate and link" },
];
</script>

<template>
  <v-menu location="bottom" :disabled="disabled">
    <template #activator="{ props: menuProps }">
      <v-btn
        v-bind="menuProps"
        icon="ph-plus"
        size="x-small"
        variant="text"
        :disabled="disabled"
        data-testid="sceneAdd"
      />
    </template>
    <v-list density="compact">
      <v-list-item
        v-for="item in items"
        :key="item.mode"
        :title="item.title"
        :data-testid="`sceneAdd_${item.mode}`"
        @click="emit('select', item.mode)"
      />
    </v-list>
  </v-menu>
</template>
