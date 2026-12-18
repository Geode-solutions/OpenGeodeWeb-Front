<script setup lang="ts">
import type { Count, SearchQuery } from "@ogw_front/types/ui";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { useCrsSelectorList } from "@ogw_front/composables/crs_selector_list";

// A column of the CRS table of the CrsSelector, by its key
type CrsTableColumnKey = string;

interface Props {
  geodeObjectType: GeodeObjectType;
  // Narrow containers: one "AUTHORITY:CODE" column and a truncated name
  compact?: boolean;
  // Shown as chips above the search, one row each, when they are in the list of this data type
  favorites: CRS[];
  recent: CRS[];
  // Only the CRS fitting the coordinates of all these data are listed, unless the user asks for all
  fittedDataIds?: DataId[];
}
const {
  geodeObjectType,
  compact = false,
  favorites,
  recent,
  fittedDataIds = [],
} = defineProps<Props>();
const selectedCrs = defineModel<CRS | undefined>();
interface Emits {
  "toggle-favorite": [crs: CRS];
  // No CRS fits: the data is probably in a local frame
  georeference: [];
}
const emit = defineEmits<Emits>();
// The star column is only shown to a parent that keeps the favorites
const canToggleFavorite = getCurrentInstance()?.vnode.props?.onToggleFavorite !== undefined;

const DEFAULT_ITEMS_PER_PAGE = 10;
const search = ref<SearchQuery>("");
const page = ref<number>(1);
const items_per_page = ref<Count>(DEFAULT_ITEMS_PER_PAGE);
const sortBy = ref<{ key: CrsTableColumnKey; order?: "asc" | "desc" }[]>([]);
const {
  crsList: crs_list,
  loading: data_table_loading,
  showAll: show_all,
  canFilter: can_filter,
  noneFits: none_fits,
} = useCrsSelectorList(
  () => geodeObjectType,
  () => fittedDataIds,
);

// Codes are only unique within an authority (e.g. EPSG:4812 and ESRI:4812)
function crs_key(crs: CRS): string {
  return `${crs.authority}:${crs.code}`;
}

// A click on the row selects it: no checkbox column. Enter does the same once the row is focused
function select_crs(crs: CRS): void {
  selectedCrs.value = crs;
}

// A chip selects its CRS and shows its row: no search, default order, on the page of the row.
// The page is set once the table has seen the new search, which sends it back to the first page
async function show_crs(crs: CRS): Promise<void> {
  select_crs(crs);
  search.value = "";
  sortBy.value = [];
  await nextTick();
  const index = crs_list.value.findIndex((listed_item) => crs_key(listed_item) === crs_key(crs));
  page.value = Math.floor(index / items_per_page.value) + 1;
}

// Vuetify passes the click event first, then the clicked row
function on_row_click(_event: Event, { item }: { item: CRS }): void {
  select_crs(item);
}

function row_props({ item }: { item: CRS }): Record<string, unknown> {
  const selected = selectedCrs.value !== undefined && crs_key(item) === crs_key(selectedCrs.value);
  return {
    class: ["crs-row", { "bg-primary": selected }],
    tabindex: 0,
    "aria-selected": selected,
    onKeydown: (event: KeyboardEvent): void => {
      if (event.key === "Enter") {
        select_crs(item);
      }
    },
  };
}

const listed_crs = computed(() => new Map(crs_list.value.map((crs) => [crs_key(crs), crs])));
const favorite_keys = computed(() => new Set(favorites.map((crs) => crs_key(crs))));

// The CRS of the list, not the given ones: a favorite of another data type is left out
function listed(shortlist: CRS[]): CRS[] {
  return shortlist.flatMap((crs) => listed_crs.value.get(crs_key(crs)) ?? []);
}

// A CRS left out of the list must not stay selected out of sight
watch(listed_crs, (listed_by_key) => {
  if (selectedCrs.value !== undefined && !listed_by_key.has(crs_key(selectedCrs.value))) {
    selectedCrs.value = undefined;
  }
});

const favorite_chips = computed(() => listed(favorites));
const recent_chips = computed(() => listed(recent));

const full_headers = [
  {
    title: "Authority",
    align: "start",
    sortable: true,
    key: "authority",
  },
  { title: "Code", align: "end", key: "code" },
  { title: "Name", align: "end", key: "name" },
] as const;

// A max width of 0 lets the name take the remaining space and truncate instead of wrapping
const compact_headers = [
  { title: "Code", align: "start", key: "code", value: crs_key, width: 110, nowrap: true },
  { title: "Name", align: "start", key: "name", maxWidth: 0, nowrap: true },
] as const;

// "All" would render the whole list (thousands of rows) at once
// oxlint-disable-next-line no-magic-numbers -- the page sizes Vuetify offers by default, "All" aside
const items_per_page_options = [10, 25, 50, 100];

const favorite_header = { title: "", key: "favorite", sortable: false, width: 48 } as const;

const headers = computed(() => {
  const base = compact ? compact_headers : full_headers;
  if (!canToggleFavorite) {
    return base;
  }
  return [favorite_header, ...base];
});
</script>

<template>
  <div
    v-if="favorite_chips.length > 0"
    data-testid="crsFavoriteRow"
    class="d-flex flex-wrap align-center ga-2 mb-2"
  >
    <span class="shortlist-label text-caption text-medium-emphasis">Favorites</span>
    <v-chip
      v-for="crs in favorite_chips"
      :key="`favorite-${crs_key(crs)}`"
      data-testid="crsFavoriteChip"
      prepend-icon="ph-fill ph-star"
      size="small"
      @click="show_crs(crs)"
    >
      {{ crs_key(crs) }}
      <v-tooltip activator="parent" :text="crs.name" location="top" />
    </v-chip>
  </div>
  <div
    v-if="recent_chips.length > 0"
    data-testid="crsRecentRow"
    class="d-flex flex-wrap align-center ga-2 mb-2"
  >
    <span class="shortlist-label text-caption text-medium-emphasis">Recent</span>
    <v-chip
      v-for="crs in recent_chips"
      :key="`recent-${crs_key(crs)}`"
      data-testid="crsRecentChip"
      prepend-icon="ph-clock-counter-clockwise"
      size="small"
      variant="outlined"
      @click="show_crs(crs)"
    >
      {{ crs_key(crs) }}
      <v-tooltip activator="parent" :text="crs.name" location="top" />
    </v-chip>
  </div>
  <v-switch
    v-if="can_filter"
    v-model="show_all"
    data-testid="crsShowAll"
    label="Show all CRSs"
    color="primary"
    density="compact"
    hide-details
    inset
  />
  <v-alert v-if="none_fits" type="info" variant="tonal" density="compact" data-testid="crsNoneFits">
    No CRS fits these coordinates: the data is probably in a local frame.
    <div class="d-flex justify-end mt-2">
      <v-btn
        size="small"
        variant="text"
        class="text-none"
        data-testid="crsNoneFitsGeoreference"
        @click="emit('georeference')"
      >
        Georeference
      </v-btn>
    </div>
  </v-alert>
  <v-text-field
    v-if="!none_fits"
    v-model="search"
    data-testid="crsSearchInput"
    :append-icon="compact ? undefined : 'ph-magnifying-glass'"
    :prepend-inner-icon="compact ? 'ph-magnifying-glass' : undefined"
    label="Search"
    single-line
    hide-details
  ></v-text-field>
  <v-data-table
    v-if="!none_fits"
    data-testid="crsTable"
    v-model:page="page"
    v-model:items-per-page="items_per_page"
    v-model:sort-by="sortBy"
    :items-per-page-options="items_per_page_options"
    :headers="headers"
    :items="crs_list"
    :item-value="crs_key"
    class="elevation-1"
    density="compact"
    fixed-header
    :row-props="row_props"
    :search="search"
    :loading="data_table_loading"
    loading-text="Loading... Please wait"
    @click:row="on_row_click"
  >
    <template #[`item.favorite`]="{ item }">
      <v-btn
        data-testid="crsFavoriteToggle"
        :icon="favorite_keys.has(crs_key(item)) ? 'ph-fill ph-star' : 'ph-star'"
        :aria-label="
          favorite_keys.has(crs_key(item)) ? 'Remove from favorites' : 'Add to favorites'
        "
        variant="text"
        size="x-small"
        @click.stop="emit('toggle-favorite', item)"
        @keydown.enter.stop
      />
    </template>
    <template v-if="compact" #[`item.name`]="{ value }">
      <v-tooltip :text="value" location="top">
        <template #activator="{ props: tooltipProps }">
          <span v-bind="tooltipProps">{{ value }}</span>
        </template>
      </v-tooltip>
    </template>
  </v-data-table>
</template>

<style scoped>
:deep(.crs-row) {
  cursor: pointer;
}

/* One width for both labels: the chips of the two rows start at the same place */
.shortlist-label {
  min-width: 64px;
}
</style>
