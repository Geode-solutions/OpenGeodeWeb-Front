<script setup lang="ts">
import { MAX_VIEWERS, type ViewerMode } from "@ogw_internal/stores/viewers/types";
import ViewerAddMenu from "@ogw_front/components/Viewers/ViewerAddMenu.vue";
import { computed } from "vue";
import { linkedViewers } from "@ogw_internal/stores/viewers/links";
import { useViewerId } from "@ogw_front/composables/viewer_id";
import { useViewersStore } from "@ogw_front/stores/viewers";

const viewersStore = useViewersStore();
const viewerId = useViewerId();

const viewer = computed(() => viewersStore.viewers.find((record) => record.id === viewerId));
// The name tells the viewers apart, so it only shows next to another viewer
const hasOtherViewers = computed(() => viewersStore.viewers.length > 1);
const isFull = computed(() => viewersStore.viewers.length >= MAX_VIEWERS);
// The other viewers of the group this viewer is linked to
const linkedNames = computed(() =>
  linkedViewers(viewersStore.links, viewerId, "camera").map(
    (linkedId) => viewersStore.viewers.find((record) => record.id === linkedId)?.name ?? linkedId,
  ),
);
const isLinked = computed(() => linkedNames.value.length > 0);

// A duplicate copies the viewer the menu was opened from
async function addViewer(mode: ViewerMode): Promise<void> {
  await viewersStore.createViewer(mode, viewerId);
}
</script>

<template>
  <div class="viewer-overlay d-flex align-center" data-testid="viewerOverlay">
    <v-chip
      v-if="hasOtherViewers"
      class="viewer-overlay-name"
      size="small"
      variant="elevated"
      data-testid="viewerName"
    >
      {{ viewer?.name }}
      <v-tooltip v-if="isLinked" location="bottom">
        <template #activator="{ props: tooltipProps }">
          <v-icon v-bind="tooltipProps" end icon="ph-link" size="small" data-testid="viewerLink" />
        </template>
        {{ linkedNames.join(", ") }} · camera + content
      </v-tooltip>
    </v-chip>
    <!-- The actions show when the pointer is over the viewer, see ViewerView -->
    <div class="viewer-overlay-actions d-flex align-center ml-1 rounded-pill">
      <ViewerAddMenu :disabled="isFull" @select="addViewer" />
      <v-menu v-if="isLinked">
        <template #activator="{ props: menuProps }">
          <v-btn
            v-bind="menuProps"
            icon="ph-dots-three-vertical"
            size="x-small"
            variant="text"
            data-testid="viewerMenu"
          />
        </template>
        <v-list density="compact">
          <v-list-item
            title="Unlink"
            data-testid="viewerUnlink"
            @click="viewersStore.unlink(viewerId)"
          />
        </v-list>
      </v-menu>
      <v-btn
        v-if="hasOtherViewers"
        icon="ph-x"
        size="x-small"
        variant="text"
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
  opacity: 0.8;
}
.viewer-overlay-actions {
  background: rgb(var(--v-theme-surface));
  opacity: 0;
  transition: opacity 0.15s;
}
.viewer-overlay:has(:focus-visible) .viewer-overlay-actions {
  opacity: 1;
}
</style>
