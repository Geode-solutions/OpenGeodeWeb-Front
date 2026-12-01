<script setup lang="ts">
import { MAX_SCENES, type SceneMode } from "@ogw_internal/stores/scenes/types";
import { computed, ref } from "vue";
import CrsOverlays from "@ogw_front/components/Viewer/CrsOverlays.vue";
import SceneAddMenu from "@ogw_front/components/Scene/SceneAddMenu.vue";
import SceneView from "@ogw_front/components/Scene/SceneView.vue";
import { useScenesStore } from "@ogw_front/stores/scenes";

const MIN_FRACTION = 0.15;
const HALF = 0.5;
const SEPARATOR_SIZE = 6;
const TWO_COLUMNS_FROM = 2;
const TWO_ROWS_FROM = 3;

const scenesStore = useScenesStore();
const grid = useTemplateRef<HTMLElement>("grid");
const columnFraction = ref(HALF);
const rowFraction = ref(HALF);

const sceneCount = computed(() => scenesStore.scenes.length);
const hasTwoColumns = computed(() => sceneCount.value >= TWO_COLUMNS_FROM);
const hasTwoRows = computed(() => sceneCount.value >= TWO_ROWS_FROM);
const isFull = computed(() => sceneCount.value >= MAX_SCENES);

const gridStyle = computed(() => ({
  gridTemplateColumns: hasTwoColumns.value
    ? `${columnFraction.value}fr ${SEPARATOR_SIZE}px ${1 - columnFraction.value}fr`
    : "1fr",
  gridTemplateRows: hasTwoRows.value
    ? `${rowFraction.value}fr ${SEPARATOR_SIZE}px ${1 - rowFraction.value}fr`
    : "1fr",
}));

// The third scene takes the whole bottom row
function cellStyle(index: number): Record<string, string> {
  const column = index % TWO_COLUMNS_FROM;
  const row = Math.floor(index / TWO_COLUMNS_FROM);
  const isAlone = index === sceneCount.value - 1 && column === 0 && row > 0;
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

// A duplicate copies the scene last used, passed explicitly
async function addScene(mode: SceneMode): Promise<void> {
  await scenesStore.createScene(mode, scenesStore.lastUsedSceneId);
}
</script>

<template>
  <div class="scenes-layout d-flex" data-testid="scenesLayout">
    <div ref="grid" class="scenes-grid" :style="gridStyle">
      <SceneView
        v-for="(scene, index) in scenesStore.scenes"
        :key="scene.id"
        :scene-id="scene.id"
        :style="cellStyle(index)"
      >
        <template #ui="slotProps">
          <slot name="ui" v-bind="slotProps"></slot>
        </template>
      </SceneView>
      <div
        v-if="hasTwoColumns"
        class="scene-separator scene-separator-column"
        :style="{ gridColumn: '2', gridRow: hasTwoRows && sceneCount === 3 ? '1' : '1 / -1' }"
        data-testid="sceneSeparatorColumn"
        @pointerdown.prevent="startResize('column', $event)"
      />
      <div
        v-if="hasTwoRows"
        class="scene-separator scene-separator-row"
        :style="{ gridColumn: '1 / -1', gridRow: '2' }"
        data-testid="sceneSeparatorRow"
        @pointerdown.prevent="startResize('row', $event)"
      />
    </div>
    <!-- The CRS tools are global: one of each, the alignment follows the scene it was opened from -->
    <CrsOverlays />
    <div class="scenes-actions d-flex flex-column align-center">
      <SceneAddMenu :disabled="isFull" @select="addScene" />
    </div>
  </div>
</template>

<style scoped>
.scenes-layout {
  width: 100%;
  height: 100%;
}
.scenes-grid {
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
}
.scenes-actions {
  flex: none;
  width: 40px;
  padding-top: 4px;
}
.scene-separator {
  z-index: 10;
  background: rgba(var(--v-border-color), var(--v-border-opacity));
}
.scene-separator-column {
  cursor: col-resize;
}
.scene-separator-row {
  cursor: row-resize;
}
</style>
