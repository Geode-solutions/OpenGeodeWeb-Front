<script setup lang="ts">
import type { GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import GlassCard from "@ogw_front/components/GlassCard.vue";
import { areaSpan } from "@ogw_front/utils/globe_area";
import { useChooseLocation } from "@ogw_front/composables/choose_location";
import { useCrsStore } from "@ogw_front/stores/crs";

// As wide as a UTM zone: a larger area does not fit in a single CRS
const MAX_SPAN_DEGREES = 6;

// MapLibre is only loaded when the dialog opens
const GlobeMap = defineAsyncComponent(
  async () => await import("@ogw_front/components/Location/GlobeMap.vue"),
);

interface Props {
  show: boolean;
}
const { show } = defineProps<Props>();
interface Emits {
  "update:show": [value: boolean];
}
const emit = defineEmits<Emits>();

const crsStore = useCrsStore();
const { chooseLocation } = useChooseLocation();
// The view of the globe, once it is ready
const area = ref<GeographicArea | undefined>(undefined);
const starting = ref(false);
const isSmallEnough = computed(
  () => area.value !== undefined && areaSpan(area.value) <= MAX_SPAN_DEGREES,
);

watch(
  () => show,
  () => {
    area.value = undefined;
  },
);

async function start(): Promise<void> {
  if (!area.value || starting.value) {
    return;
  }
  starting.value = true;
  try {
    await chooseLocation(area.value);
    emit("update:show", false);
  } catch {
    // The request feedback already shows the error: the dialog stays open to try again
  } finally {
    starting.value = false;
  }
}

function openProjectCrs(): void {
  emit("update:show", false);
  crsStore.requestProjectCrsEdit();
}
</script>

<template>
  <v-dialog
    :model-value="show"
    scrollable
    max-width="800"
    @update:model-value="emit('update:show', $event)"
  >
    <GlassCard variant="panel" padding="pa-4 pa-sm-8" data-testid="chooseLocationDialog">
      <v-card-title class="pb-2 text-h5 font-weight-bold d-flex align-center">
        <v-icon icon="ph-globe-hemisphere-west" class="mr-3 text-h4" color="primary" />
        Choose location
      </v-card-title>
      <v-card-text class="pt-4 px-0 pb-0">
        <div class="globe">
          <!-- Removed as soon as the dialog closes, to free its WebGL context -->
          <GlobeMap v-if="show" @update:area="area = $event" />
          <v-progress-circular v-if="!area" class="globe-loading" color="primary" indeterminate />
        </div>
        <p class="hint text-medium-emphasis mt-2" aria-live="polite">
          <template v-if="!isSmallEnough">Zoom in to choose an area</template>
        </p>
      </v-card-text>
      <v-card-actions class="px-0 pb-0 mt-2 flex-wrap">
        <v-btn
          variant="text"
          color="primary"
          size="large"
          class="text-none rounded-pill"
          @click="emit('update:show', false)"
        >
          <v-icon start>ph-x-circle</v-icon>
          Cancel
        </v-btn>
        <v-btn
          variant="text"
          color="primary"
          size="large"
          class="text-none rounded-pill"
          data-testid="knowMyCrs"
          :disabled="starting"
          @click="openProjectCrs"
        >
          I know my CRS
        </v-btn>
        <v-spacer />
        <v-btn
          color="accent"
          size="large"
          variant="flat"
          class="text-none rounded-pill font-weight-bold"
          data-testid="startHere"
          :disabled="!isSmallEnough || starting"
          :loading="starting"
          @click="start"
        >
          <v-icon start>ph-map-pin</v-icon>
          Start here
        </v-btn>
      </v-card-actions>
    </GlassCard>
  </v-dialog>
</template>

<style scoped>
.globe {
  position: relative;
  /* What the title and the buttons leave in a low window */
  height: clamp(200px, 100vh - 360px, 480px);
}
.globe-loading {
  position: absolute;
  inset: 0;
  margin: auto;
}
/* Keeps its place when empty: the buttons do not move while the user zooms */
.hint {
  min-height: 1.5em;
}
</style>
