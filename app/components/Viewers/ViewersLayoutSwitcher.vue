<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { MAX_VIEWERS } from "@ogw_internal/stores/viewers/types";
import { onClickOutside } from "@vueuse/core";
import { useViewersStore } from "@ogw_front/stores/viewers";

const viewersStore = useViewersStore();

// One button per layout, unfolded in a row: its cells sketch the grid of ViewersLayout
const LAYOUTS = Array.from({ length: MAX_VIEWERS }, (_unused, index) => index + 1);
const count = computed(() => viewersStore.viewers.length);
// The activator already shows the current layout: the unfolded list offers the others
const otherLayouts = computed(() => LAYOUTS.filter((layout) => layout !== count.value));
const hasViewers = computed(() => count.value > 0);
const hasOtherViewers = computed(() => count.value > 1);
const open = ref(false);
const dial = useTemplateRef<HTMLElement>("dial");
onClickOutside(dial, () => {
  open.value = false;
});
const synced = computed(() => viewersStore.everyViewerSynced);

function tooltipOf(layout: number): string {
  return layout === 1 ? "One viewer" : `${layout} viewers side by side`;
}

async function select(layout: number): Promise<void> {
  open.value = false;
  if (layout !== count.value) {
    await viewersStore.setViewerCount(layout);
  }
}
</script>

<template>
  <div v-if="hasViewers" class="d-flex align-center ga-2">
    <!-- One rounded group: the current layout, and the other layouts unfolded on its left -->
    <div
      ref="dial"
      class="viewers-layouts d-flex align-center"
      :class="{ 'viewers-layouts-open': open }"
      data-testid="viewersLayoutDial"
    >
      <v-expand-x-transition>
        <div v-if="open" class="d-flex align-center ga-1 pr-1">
          <v-btn
            v-for="layout in otherLayouts"
            :key="layout"
            v-tooltip:bottom="tooltipOf(layout)"
            icon
            size="small"
            variant="text"
            :aria-label="tooltipOf(layout)"
            :data-testid="`viewersLayout_${layout}`"
            @click="select(layout)"
          >
            <span class="viewers-layout-glyph" :class="`viewers-layout-glyph-${layout}`">
              <span v-for="cell in layout" :key="cell" />
            </span>
          </v-btn>
        </div>
      </v-expand-x-transition>
      <v-btn
        v-tooltip:bottom="{ text: 'Viewers layout', disabled: open }"
        icon
        size="small"
        :variant="open ? 'tonal' : 'text'"
        :color="open ? 'primary' : undefined"
        aria-label="Viewers layout"
        :aria-expanded="open"
        data-testid="viewersLayoutCurrent"
        @click="open = !open"
      >
        <span class="viewers-layout-glyph" :class="`viewers-layout-glyph-${count}`">
          <span v-for="cell in count" :key="cell" />
        </span>
      </v-btn>
    </div>
    <v-expand-x-transition>
      <v-btn
        v-if="hasOtherViewers"
        v-tooltip:bottom="
          synced ? 'Cameras synced: click to unsync' : 'Sync the cameras of every viewer'
        "
        icon
        size="small"
        variant="text"
        :class="{ 'viewers-sync-on': synced }"
        :aria-pressed="synced"
        :aria-label="synced ? 'Unsync the cameras' : 'Sync the cameras'"
        data-testid="viewersSyncSwitch"
        @click="viewersStore.syncEveryCamera(!synced)"
      >
        <v-icon :icon="synced ? 'ph-link-simple' : 'ph-link-simple-break'" size="20" />
      </v-btn>
    </v-expand-x-transition>
  </div>
</template>

<style scoped>
/* One variant in both states, so that only the colors move: swapping variants flashed the button */
.viewers-sync-on {
  background: rgb(var(--v-theme-primary)) !important;
  color: rgb(var(--v-theme-on-primary)) !important;
}
/* The group gets its rounded surface when it unfolds, like the app's menus */
.viewers-layouts {
  height: 44px;
  padding: 0 4px;
  border-radius: 999px;
  border: 1px solid transparent;
  transition:
    background 0.2s,
    border-color 0.2s,
    box-shadow 0.2s;
}
.viewers-layouts-open {
  background: rgb(var(--v-theme-surface));
  border-color: rgba(var(--v-border-color), var(--v-border-opacity));
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
}
.viewers-layouts .v-btn {
  width: 36px;
  height: 36px;
  margin: 0;
}
.v-btn {
  transition:
    background 0.2s,
    color 0.2s;
}
/* The same grid as ViewersLayout: two columns from two viewers, the third one alone on the bottom row */
.viewers-layout-glyph {
  display: grid;
  gap: 2px;
  width: 18px;
  height: 13px;
}
.viewers-layout-glyph > span {
  border: 1.5px solid currentColor;
  border-radius: 2px;
}
.viewers-layout-glyph-2 {
  grid-template-columns: 1fr 1fr;
}
.viewers-layout-glyph-3,
.viewers-layout-glyph-4 {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
}
.viewers-layout-glyph-3 > span:last-child {
  grid-column: 1 / 3;
}
</style>
