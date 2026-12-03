<script setup lang="ts">
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import { computed } from "vue";
import { isDirectlyLinked } from "@ogw_internal/stores/viewers/links";
import { viewerSyncColor } from "@ogw_internal/stores/viewers/sync_colors";

interface Props {
  viewerIds: [ViewerId, ViewerId];
}

const { viewerIds } = defineProps<Props>();

const viewersStore = useViewersStore();

const names = computed(() =>
  viewerIds.map((id) => viewersStore.viewers.find((record) => record.id === id)?.name ?? id),
);
// The bridge shows the direct link between its two viewers
const isSynced = computed(() => isDirectlyLinked(viewersStore.links, viewerIds[0], viewerIds[1]));
const style = computed((): Record<string, string> => {
  const color = viewerSyncColor(
    viewersStore.links,
    viewersStore.viewers.map((viewer) => viewer.id),
    viewerIds[0],
  );
  if (!isSynced.value || color === undefined) {
    return {};
  }
  return { "--ogw-sync-color": color };
});
const tooltip = computed(() =>
  isSynced.value
    ? `Stop syncing ${names.value[0]} and ${names.value[1]}`
    : `Sync the cameras of ${names.value[0]} and ${names.value[1]}`,
);
</script>

<template>
  <button
    v-tooltip="tooltip"
    type="button"
    class="viewer-sync-bridge"
    :class="{ 'viewer-sync-bridge-on': isSynced }"
    :style="style"
    :aria-pressed="isSynced"
    :aria-label="tooltip"
    data-testid="viewerSyncBridge"
    @pointerdown.stop
    @click="viewersStore.toggleSync(viewerIds[0], viewerIds[1])"
  >
    <v-icon :icon="isSynced ? 'ph-link-simple' : 'ph-link-simple-break'" size="16" />
  </button>
</template>

<style scoped>
/* Sits on the gap between two neighbouring viewers */
.viewer-sync-bridge {
  position: absolute;
  transform: translate(-50%, -50%);
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: rgb(var(--v-theme-surface));
  color: rgba(var(--v-theme-on-surface), 0.55);
  border: 1px dashed rgba(var(--v-theme-on-surface), 0.35);
  transition:
    transform 0.15s,
    background 0.2s,
    box-shadow 0.2s;
}
.viewer-sync-bridge:hover {
  transform: translate(-50%, -50%) scale(1.12);
  color: rgb(var(--v-theme-on-surface));
}
.viewer-sync-bridge-on {
  background: var(--ogw-sync-color);
  color: rgb(var(--v-theme-on-primary));
  border: 2px solid rgb(var(--v-theme-surface));
  box-shadow: 0 0 12px var(--ogw-sync-color);
}
.viewer-sync-bridge-on:hover {
  color: rgb(var(--v-theme-on-primary));
}
</style>
