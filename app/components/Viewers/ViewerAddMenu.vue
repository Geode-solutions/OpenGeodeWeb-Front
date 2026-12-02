<script setup lang="ts">
import type { ViewerMode } from "@ogw_internal/stores/viewers/types";

interface Props {
  disabled: boolean;
}

const { disabled } = defineProps<Props>();

const emit = defineEmits<{
  select: [mode: ViewerMode];
}>();

const items: { mode: ViewerMode; title: string }[] = [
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
        data-testid="viewerAdd"
      />
    </template>
    <v-list density="compact">
      <v-list-item
        v-for="item in items"
        :key="item.mode"
        :title="item.title"
        :data-testid="`viewerAdd_${item.mode}`"
        @click="emit('select', item.mode)"
      />
    </v-list>
  </v-menu>
</template>
