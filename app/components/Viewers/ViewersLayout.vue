<script setup lang="ts">
import { computed, ref } from "vue";
import CrsOverlays from "@ogw_front/components/Viewer/CrsOverlays.vue";
import ViewerView from "@ogw_front/components/Viewers/ViewerView.vue";
import { useViewersStore } from "@ogw_front/stores/viewers";

const MIN_FRACTION = 0.15;
const HALF = 0.5;
// The app may widen the gap between the viewers, see --ogw-viewers-gap
const SEPARATOR_SIZE = "var(--ogw-viewers-gap, 6px)";
const TWO_COLUMNS_FROM = 2;
const TWO_ROWS_FROM = 3;

const viewersStore = useViewersStore();
const grid = useTemplateRef<HTMLElement>("grid");
const columnFraction = ref(HALF);
const rowFraction = ref(HALF);

const viewerCount = computed(() => viewersStore.viewers.length);
const hasTwoColumns = computed(() => viewerCount.value >= TWO_COLUMNS_FROM);
const hasTwoRows = computed(() => viewerCount.value >= TWO_ROWS_FROM);

const gridStyle = computed(() => ({
  gridTemplateColumns: hasTwoColumns.value
    ? `${columnFraction.value}fr ${SEPARATOR_SIZE} ${1 - columnFraction.value}fr`
    : "1fr",
  gridTemplateRows: hasTwoRows.value
    ? `${rowFraction.value}fr ${SEPARATOR_SIZE} ${1 - rowFraction.value}fr`
    : "1fr",
}));

// The third viewer takes the whole bottom row
function cellStyle(index: number): Record<string, string> {
  const column = index % TWO_COLUMNS_FROM;
  const row = Math.floor(index / TWO_COLUMNS_FROM);
  const isAlone = index === viewerCount.value - 1 && column === 0 && row > 0;
  return {
    gridColumn: isAlone ? "1 / 4" : `${column * 2 + 1}`,
    gridRow: `${row * 2 + 1}`,
  };
}

function clampFraction(value: number): number {
  return Math.min(Math.max(value, MIN_FRACTION), 1 - MIN_FRACTION);
}

function startResize(axis: "column" | "row", event: PointerEvent): void {
  const element = grid.value;
  if (!element) {
    return;
  }
  const rect = element.getBoundingClientRect();
  const target = event.currentTarget as HTMLElement;
  target.setPointerCapture(event.pointerId);
  function move(moveEvent: PointerEvent): void {
    if (axis === "column") {
      columnFraction.value = clampFraction((moveEvent.clientX - rect.left) / rect.width);
    } else {
      rowFraction.value = clampFraction((moveEvent.clientY - rect.top) / rect.height);
    }
  }
  function stop(): void {
    target.removeEventListener("pointermove", move);
    target.removeEventListener("pointerup", stop);
  }
  target.addEventListener("pointermove", move);
  target.addEventListener("pointerup", stop);
}
</script>

<template>
  <div class="viewers-layout d-flex" data-testid="viewersLayout">
    <div ref="grid" class="viewers-grid" :style="gridStyle">
      <ViewerView
        v-for="(viewer, index) in viewersStore.viewers"
        :key="viewer.id"
        :viewer-id="viewer.id"
        :style="cellStyle(index)"
      >
        <template #ui="slotProps">
          <slot name="ui" v-bind="slotProps"></slot>
        </template>
      </ViewerView>
      <div
        v-if="hasTwoColumns"
        class="viewer-separator viewer-separator-column"
        :style="{ gridColumn: '2', gridRow: hasTwoRows && viewerCount === 3 ? '1' : '1 / -1' }"
        data-testid="viewerSeparatorColumn"
        @pointerdown.prevent="startResize('column', $event)"
      />
      <div
        v-if="hasTwoRows"
        class="viewer-separator viewer-separator-row"
        :style="{ gridColumn: '1 / -1', gridRow: '2' }"
        data-testid="viewerSeparatorRow"
        @pointerdown.prevent="startResize('row', $event)"
      />
    </div>
    <!-- The CRS tools are global: one of each, the alignment follows the viewer it was opened from -->
    <CrsOverlays />
  </div>
</template>

<style scoped>
.viewers-layout {
  width: 100%;
  height: 100%;
}
.viewers-grid {
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}
/* The app may give the gap the color of its own background, so that each viewer floats on it */
.viewer-separator {
  z-index: 10;
  background: var(--ogw-viewers-gap-color, rgba(var(--v-border-color), var(--v-border-opacity)));
}
.viewer-separator-column {
  cursor: col-resize;
}
.viewer-separator-row {
  cursor: row-resize;
}
</style>
