<script setup lang="ts">
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import HybridRenderingView from "@ogw_front/components/HybridRenderingView.vue";
import ViewerOverlay from "@ogw_front/components/Viewers/ViewerOverlay.vue";
import { computed } from "vue";
import { provideViewerId } from "@ogw_front/composables/viewer_id";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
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
// The view stays hidden until it shows its data with their styles, tools and camera, at its own size
const hybridViewerStore = useHybridViewerStore(viewerId);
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
      <Transition name="viewer-preparing">
        <div
          v-if="hybridViewerStore.is_preparing"
          class="viewer-preparing"
          data-testid="viewerPreparing"
        >
          <v-progress-circular indeterminate color="primary" />
        </div>
      </Transition>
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
/* Above the view and its tools, below the viewer's name (ViewerOverlay.vue, z-index 5) */
.viewer-preparing {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgb(var(--v-theme-surface));
}
/* Shown at once, as a fade in would show the view it hides; it fades out on the ready view */
.viewer-preparing-leave-active {
  transition: opacity 0.2s ease-out;
}
.viewer-preparing-leave-to {
  opacity: 0;
}
.viewer-body {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}
</style>
