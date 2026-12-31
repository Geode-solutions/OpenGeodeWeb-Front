<script setup lang="ts">
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import CrsSelector from "@ogw_front/components/CrsSelector.vue";
import GlassCard from "@ogw_front/components/GlassCard.vue";
import { formatCrs } from "@ogw_front/utils/crs";
import { useChooseLocation } from "@ogw_front/composables/choose_location";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsShortlist } from "@ogw_front/composables/crs_shortlist";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

// The geographic CRS list is the same for every data type

const LIST_TYPE = "PointSet3D";

interface Props {
  show: boolean;
}
const { show } = defineProps<Props>();
interface Emits {
  "update:show": [value: boolean];
  changed: [];
}
const emit = defineEmits<Emits>();

const crsStore = useCrsStore();
const { canChooseLocation } = useChooseLocation();
const { changeProjectCrs } = useCrs();
const { adoptProjectCrs } = useProjectCrs();
const { favorites, recent, toggleFavorite, recordUse } = useCrsShortlist();
const selectedCrs = ref<CRS | undefined>(undefined);
const changing = ref(false);

watch(
  () => show,
  (value) => {
    if (value) {
      selectedCrs.value = undefined;
    }
  },
);

function chooseOnGlobe(): void {
  emit("update:show", false);
  crsStore.requestLocation();
}

async function apply(): Promise<void> {
  const crs = selectedCrs.value;
  if (!crs || changing.value) {
    return;
  }
  changing.value = true;
  try {
    if (!(await changeProjectCrs(crs))) {
      return;
    }
    await adoptProjectCrs(crs);
    recordUse(crs);
    emit("changed");
    emit("update:show", false);
  } catch {
    // The request feedback already shows the error: the dialog stays open to pick another CRS
  } finally {
    changing.value = false;
  }
}
</script>

<template>
  <v-dialog
    :model-value="show"
    scrollable
    max-width="800"
    @update:model-value="emit('update:show', $event)"
  >
    <GlassCard variant="panel" padding="pa-8" :width="800">
      <v-card-title class="pb-2 text-h5 font-weight-bold d-flex align-center">
        <v-icon icon="ph-globe-hemisphere-west" class="mr-3 text-h4" color="primary" />
        Project CRS
      </v-card-title>
      <v-card-subtitle class="ma-0">
        Current CRS:
        <span data-testid="projectCrsCurrent">{{ formatCrs(crsStore.projectCrs) }}</span>
      </v-card-subtitle>
      <v-card-text class="pt-8 px-0">
        <p class="text-medium-emphasis mb-4">
          Every georeferenced data is converted to the new CRS.
        </p>
        <CrsSelector
          v-model="selectedCrs"
          :geode-object-type="LIST_TYPE"
          :favorites="favorites"
          :recent="recent"
          @toggle-favorite="toggleFavorite"
        />
      </v-card-text>
      <v-card-actions class="px-0 pb-0 mt-4 flex-wrap">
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
          v-if="canChooseLocation"
          variant="text"
          color="primary"
          size="large"
          class="text-none rounded-pill"
          data-testid="chooseOnGlobe"
          :disabled="changing"
          @click="chooseOnGlobe"
        >
          <v-icon start>ph-globe-hemisphere-west</v-icon>
          Choose on the globe
        </v-btn>
        <v-spacer />
        <v-btn
          color="accent"
          size="large"
          variant="flat"
          data-testid="projectCrsApply"
          :disabled="!selectedCrs || changing"
          :loading="changing"
          class="text-none rounded-pill font-weight-bold"
          @click="apply"
        >
          <v-icon start>ph-arrows-left-right</v-icon>
          Change project CRS
        </v-btn>
      </v-card-actions>
    </GlassCard>
  </v-dialog>
</template>
