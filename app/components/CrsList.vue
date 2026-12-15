<script setup lang="ts">
import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import { formatCrs, formatCrsCode, sameCrs } from "@ogw_front/utils/crs";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";

interface Props {
  itemId: DataId;
}
const { itemId } = defineProps<Props>();

interface Emits {
  activated: [];
}
const emit = defineEmits<Emits>();

// One CRS of the data, in one dimension
interface CrsListEntry {
  name: string;
  dimension: number;
  active: boolean;
  crs_info?: CRS;
}

// From the dimension of the scene down to the native coordinates of wires and wells
const DIMENSIONS = [3, 2, 1];
const LOCAL_COORDINATES = "None (local coordinates)";

const backStore = useBackStore();
const crsStore = useCrsStore();
const { setActiveCrs } = useCrs();
const entries = ref<CrsListEntry[]>([]);
const defaultCrs = ref<DefaultCRS | undefined>(undefined);
const loading = ref(false);
const activating = ref(false);
// The geographic CRS last activated, compared to the project one
const activatedCrs = ref<CRS | undefined>(undefined);

const groups = computed(() =>
  DIMENSIONS.map((dimension) => ({
    dimension,
    entries: entries.value.filter((entry) => entry.dimension === dimension),
  })).filter((group) => group.entries.length > 0),
);

// The data is not converted: the user is told it now differs from the project
const mismatch = computed(() => {
  const project = crsStore.projectCrs;
  if (activatedCrs.value === undefined || project === undefined) {
    return undefined;
  }
  if (sameCrs(activatedCrs.value, project)) {
    return undefined;
  }
  return formatCrsCode(project);
});

// Each dimension has its active CRS: the default one is the one drawn in the scene
function isDefault(entry: CrsListEntry): boolean {
  return entry.name === defaultCrs.value?.name && entry.dimension === defaultCrs.value.dimension;
}

function describeCrs(entry: CrsListEntry): string {
  if (entry.crs_info === undefined) {
    return LOCAL_COORDINATES;
  }
  return formatCrs(entry.crs_info);
}

async function fetchList(): Promise<void> {
  loading.value = true;
  try {
    const response = await backStore.request({
      schema: back_schemas.opengeodeweb_back.crs.crs_list,
      params: { id: itemId },
    });
    entries.value = response.crs_list;
    defaultCrs.value = response.default_crs;
  } finally {
    loading.value = false;
  }
}

async function activate(entry: CrsListEntry): Promise<void> {
  if (activating.value) {
    return;
  }
  activating.value = true;
  try {
    // The id is enough: the stored item may not be read yet
    await setActiveCrs(itemId, entry.dimension, entry.name);
    activatedCrs.value = entry.crs_info;
    emit("activated");
    await fetchList();
  } finally {
    activating.value = false;
  }
}

onMounted(fetchList);
</script>

<template>
  <div data-testid="crsList">
    <v-progress-circular
      v-if="loading && entries.length === 0"
      data-testid="crsCurrentLoading"
      indeterminate
      size="16"
      width="2"
    />
    <span v-else-if="entries.length === 0" data-testid="crsCurrentValue">
      {{ LOCAL_COORDINATES }}
    </span>
    <div
      v-for="group in groups"
      :key="group.dimension"
      :data-testid="`crsGroup-${group.dimension}`"
    >
      <div class="text-caption font-weight-bold mt-2">{{ group.dimension }}D</div>
      <div
        v-for="entry in group.entries"
        :key="entry.name"
        class="d-flex align-center ga-2 text-body-2"
      >
        <span class="font-weight-medium">{{ entry.name }}</span>
        <span
          class="text-medium-emphasis"
          :data-testid="isDefault(entry) ? 'crsCurrentValue' : undefined"
        >
          {{ describeCrs(entry) }}
        </span>
        <v-spacer />
        <v-chip
          v-if="entry.active"
          :data-testid="`crsActive-${entry.dimension}-${entry.name}`"
          size="small"
          :color="isDefault(entry) ? 'primary' : undefined"
          variant="tonal"
        >
          {{ isDefault(entry) ? "Displayed" : "Active" }}
        </v-chip>
        <v-btn
          v-else
          :data-testid="`crsActivate-${entry.dimension}-${entry.name}`"
          size="small"
          variant="text"
          class="text-none"
          :disabled="activating"
          @click="activate(entry)"
        >
          Activate
        </v-btn>
      </div>
    </div>
    <v-alert
      v-if="mismatch"
      type="warning"
      variant="tonal"
      density="compact"
      class="mt-2"
      data-testid="crsActiveMismatch"
    >
      This CRS differs from the project CRS ({{ mismatch }}). The data is not converted.
    </v-alert>
  </div>
</template>
