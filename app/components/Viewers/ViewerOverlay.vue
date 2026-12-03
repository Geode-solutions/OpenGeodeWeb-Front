<script setup lang="ts">
import { computed } from "vue";
import { useViewerId } from "@ogw_front/composables/viewer_id";
import { useViewersStore } from "@ogw_front/stores/viewers";

const viewersStore = useViewersStore();
const viewerId = useViewerId();

const viewer = computed(() => viewersStore.viewers.find((record) => record.id === viewerId));
// The name tells the viewers apart, so it only shows next to another viewer
const hasOtherViewers = computed(() => viewersStore.viewers.length > 1);
</script>

<template>
  <div class="viewer-overlay d-flex align-center" data-testid="viewerOverlay">
    <!-- The pill names the viewer and closes it: its sync shows on the bridges between viewers -->
    <div
      v-if="hasOtherViewers"
      class="viewer-overlay-name d-flex align-center ga-1"
      data-testid="viewerName"
    >
      <span class="mr-1">{{ viewer?.name }}</span>
      <v-btn
        v-tooltip:bottom="'Close viewer'"
        icon="ph-x"
        size="x-small"
        density="comfortable"
        variant="text"
        aria-label="Close viewer"
        data-testid="viewerClose"
        @click="viewersStore.closeViewer(viewerId)"
      />
    </div>
  </div>
</template>

<style scoped>
/* Next to the view toolbar, clear of the tree view on the left */
.viewer-overlay {
  position: absolute;
  top: 22px;
  right: 68px;
  z-index: 5;
}
.viewer-overlay-name {
  background: rgba(var(--v-theme-surface), 0.85);
  border-radius: 999px;
  padding: 2px 2px 2px 12px;
  font-size: 12px;
  font-weight: 500;
  min-height: 28px;
}
</style>
