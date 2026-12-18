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
  // The CRS chosen to show the data in, when not its default one
  displayedCrs?: DefaultCRS;
}
const { itemId, displayedCrs = undefined } = defineProps<Props>();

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

// From the dimension of the scene down: a data is shown in 3D, else in 2D, else in 1D
const DIMENSIONS = [3, 2, 1];
const LOCAL_COORDINATES = "None (local coordinates)";
const MENU_MAX_HEIGHT = 300;

const backStore = useBackStore();
const crsStore = useCrsStore();
const { setActiveCrs } = useCrs();
const entries = ref<CrsListEntry[]>([]);
const defaultCrs = ref<DefaultCRS | undefined>(undefined);
const loading = ref(false);
const activating = ref(false);
// The geographic CRS last activated, compared to the project one
const activatedCrs = ref<CRS | undefined>(undefined);

// Only the active CRS takes a row: the others are in a menu, so the dialog keeps its height
const groups = computed(() =>
  DIMENSIONS.map((dimension) => {
    const dimensionEntries = entries.value.filter((entry) => entry.dimension === dimension);
    return {
      dimension,
      active: dimensionEntries.filter((entry) => entry.active),
      others: dimensionEntries.filter((entry) => !entry.active),
    };
  }).filter((group) => group.active.length + group.others.length > 0),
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

// Each dimension has its active CRS: the one drawn in the scene is the chosen one, else the default one
const shownCrs = computed(() => displayedCrs ?? defaultCrs.value);

function isDisplayed(entry: CrsListEntry): boolean {
  return entry.name === shownCrs.value?.name && entry.dimension === shownCrs.value.dimension;
}

function describeCrs(entry: CrsListEntry): string {
  if (entry.crs_info === undefined) {
    return LOCAL_COORDINATES;
  }
  return formatCrs(entry.crs_info);
}

// The CRSs assigned from here are named by their code: not repeated before the description
function hasOwnName(entry: CrsListEntry): boolean {
  return entry.crs_info === undefined || entry.name !== formatCrsCode(entry.crs_info);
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
      class="d-flex align-center ga-2 mt-2"
    >
      <span class="dimension-label text-caption font-weight-bold">{{ group.dimension }}D</span>
      <div class="active-entries flex-grow-1">
        <div
          v-for="entry in group.active"
          :key="entry.name"
          class="d-flex align-center ga-2 text-body-2"
        >
          <span v-if="hasOwnName(entry)" class="font-weight-medium">{{ entry.name }}</span>
          <span
            class="text-medium-emphasis text-truncate"
            :title="describeCrs(entry)"
            :data-testid="isDisplayed(entry) ? 'crsCurrentValue' : undefined"
          >
            {{ describeCrs(entry) }}
          </span>
          <v-spacer />
          <v-chip
            v-if="isDisplayed(entry)"
            :data-testid="`crsActive-${entry.dimension}-${entry.name}`"
            size="small"
            color="primary"
            variant="tonal"
            class="flex-shrink-0"
          >
            Displayed
          </v-chip>
          <v-btn
            v-else
            :data-testid="`crsDisplay-${entry.dimension}-${entry.name}`"
            size="small"
            variant="tonal"
            class="text-none flex-shrink-0"
            :disabled="activating"
            @click="activate(entry)"
          >
            Display
          </v-btn>
        </div>
      </div>
      <v-menu v-if="group.others.length > 0" location="bottom end" :max-height="MENU_MAX_HEIGHT">
        <template #activator="{ props: menuProps }">
          <v-btn
            v-bind="menuProps"
            :data-testid="`crsOthers-${group.dimension}`"
            size="small"
            variant="text"
            class="text-none flex-shrink-0"
            append-icon="ph-caret-down"
            :disabled="activating"
          >
            {{ group.others.length }} more
          </v-btn>
        </template>
        <v-list density="compact">
          <v-list-subheader>Display another CRS</v-list-subheader>
          <v-list-item
            v-for="entry in group.others"
            :key="entry.name"
            :data-testid="`crsActivate-${entry.dimension}-${entry.name}`"
            class="crs-menu-item"
            @click="activate(entry)"
          >
            <span v-if="hasOwnName(entry)" class="font-weight-medium mr-2">{{ entry.name }}</span>
            <span class="text-medium-emphasis">{{ describeCrs(entry) }}</span>
          </v-list-item>
        </v-list>
      </v-menu>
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

<style scoped>
.dimension-label {
  min-width: 24px;
}

/* Lets a long CRS name truncate instead of pushing the menu out of the dialog */
.active-entries {
  min-width: 0;
}

.crs-menu-item {
  transition: background 0.2s ease;
  border-radius: 8px;
  margin: 2px 6px;
}

.crs-menu-item:hover {
  background: rgba(var(--v-theme-secondary), 0.1);
}
</style>
