<script setup lang="ts">
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import ViewerOverlay from "@ogw_front/components/Viewers/ViewerOverlay.vue";
import { computed } from "vue";
import { provideViewerId } from "@ogw_front/composables/viewer_id";
import { viewerSyncColor } from "@ogw_internal/stores/viewers/sync_colors";

interface Props {
  viewerId: ViewerId;
}

const { viewerId } = defineProps<Props>();

provideViewerId(viewerId);

const viewersStore = useViewersStore();
// Each sync group has its own color: the viewers of a group wear it around them
const syncColor = computed(() =>
  viewerSyncColor(
    viewersStore.links,
    viewersStore.viewers.map((viewer) => viewer.id),
    viewerId,
  ),
);
const isSynced = computed(() => syncColor.value !== undefined);
const style = computed((): Record<string, string> => {
  if (syncColor.value === undefined) {
    return {};
  }
  return { "--ogw-sync-color": syncColor.value };
});
</script>

<template>
  <div
    class="viewer-view d-flex flex-column"
    :class="{ 'viewer-view-synced': isSynced }"
    :style="style"
    :data-viewer-id="viewerId"
    data-testid="viewerView"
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
  transition:
    box-shadow 0.25s,
    border-color 0.25s;
}
/* A synced viewer glows with the color of its group, drawn above the canvas */
.viewer-view-synced::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 6;
  pointer-events: none;
  border-radius: inherit;
  border: 2px solid var(--ogw-sync-color);
  box-shadow: inset 0 0 18px -6px var(--ogw-sync-color);
}
.viewer-body {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}
</style>
