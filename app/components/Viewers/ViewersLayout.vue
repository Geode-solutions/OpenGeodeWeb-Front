<script setup lang="ts">
import { computed, ref } from "vue";
import CrsOverlays from "@ogw_front/components/Viewer/CrsOverlays.vue";
import ViewerHostUi from "@ogw_front/components/Viewers/ViewerHostUi.vue";
import ViewerSyncBridge from "@ogw_front/components/Viewers/ViewerSyncBridge.vue";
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

interface Bridge {
  key: string;
  viewerIds: [string, string];
  position: number;
}

// The neighbours that a separator parts: index pairs and where along the separator their bridge sits
const PERCENT = 100;
function bridgesOf(pairs: [number, number, number][]): Bridge[] {
  return pairs.flatMap(([first, second, position]) => {
    const firstId = viewersStore.viewers[first]?.id;
    const secondId = viewersStore.viewers[second]?.id;
    if (firstId === undefined || secondId === undefined) {
      return [];
    }
    return [
      {
        key: `${firstId}-${secondId}`,
        viewerIds: [firstId, secondId],
        position: position * PERCENT,
      },
    ];
  });
}
const FOUR_VIEWERS = 4;
const columnBridges = computed((): Bridge[] => {
  if (viewerCount.value !== FOUR_VIEWERS) {
    return bridgesOf([[0, 1, HALF]]);
  }
  return bridgesOf([
    [0, 1, rowFraction.value / 2],
    [2, 3, (1 + rowFraction.value) / 2],
  ]);
});
// With three viewers, the bottom one neighbours both top ones
const rowBridges = computed((): Bridge[] => {
  const bottomRight = viewerCount.value === FOUR_VIEWERS ? 3 : 2;
  return bridgesOf([
    [0, 2, columnFraction.value / 2],
    [1, bottomRight, (1 + columnFraction.value) / 2],
  ]);
});

function clampFraction(value: number): number {
  return Math.min(Math.max(value, MIN_FRACTION), 1 - MIN_FRACTION);
}

// The crossing of the two separators resizes both at once
function startResize(axis: "column" | "row" | "both", event: PointerEvent): void {
  const element = grid.value;
  if (!element) {
    return;
  }
  const rect = element.getBoundingClientRect();
  const target = event.currentTarget as HTMLElement;
  target.setPointerCapture(event.pointerId);
  function move(moveEvent: PointerEvent): void {
    if (axis !== "row") {
      columnFraction.value = clampFraction((moveEvent.clientX - rect.left) / rect.width);
    }
    if (axis !== "column") {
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
        <!-- Each viewer shows its UI and its own right-click menu, unless the app gives its own UI -->
        <template #ui="slotProps">
          <slot name="ui" v-bind="slotProps"><ViewerHostUi /></slot>
        </template>
      </ViewerView>
      <div
        v-if="hasTwoColumns"
        class="viewer-separator viewer-separator-column"
        :style="{ gridColumn: '2', gridRow: hasTwoRows && viewerCount === 3 ? '1' : '1 / -1' }"
        data-testid="viewerSeparatorColumn"
        @pointerdown.prevent="startResize('column', $event)"
      >
        <ViewerSyncBridge
          v-for="bridge in columnBridges"
          :key="bridge.key"
          :viewer-ids="bridge.viewerIds"
          :style="{ top: `${bridge.position}%`, left: '50%' }"
        />
      </div>
      <div
        v-if="hasTwoRows"
        class="viewer-separator viewer-separator-row"
        :style="{ gridColumn: '1 / -1', gridRow: '2' }"
        data-testid="viewerSeparatorRow"
        @pointerdown.prevent="startResize('row', $event)"
      >
        <ViewerSyncBridge
          v-for="bridge in rowBridges"
          :key="bridge.key"
          :viewer-ids="bridge.viewerIds"
          :style="{ left: `${bridge.position}%`, top: '50%' }"
        />
      </div>
      <div
        v-if="hasTwoRows"
        class="viewer-separator-crossing"
        :style="{ left: `${columnFraction * PERCENT}%`, top: `${rowFraction * PERCENT}%` }"
        data-testid="viewerSeparatorCrossing"
        @pointerdown.prevent="startResize('both', $event)"
      ></div>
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
  position: relative;
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}
/* The gap shows the background of the app, so that each viewer floats on it; the app may give it a color, see
   --ogw-viewers-gap-color */
.viewer-separator {
  position: relative;
  z-index: 10;
  background: var(--ogw-viewers-gap-color, transparent);
}
.viewer-separator-column {
  cursor: col-resize;
}
.viewer-separator-row {
  cursor: row-resize;
}
/* Where the separators cross: an invisible area above both, whose cursor tells it moves the crossing */
.viewer-separator-crossing {
  position: absolute;
  z-index: 11;
  transform: translate(-50%, -50%);
  width: 24px;
  height: 24px;
  cursor: move;
  touch-action: none;
}
</style>
