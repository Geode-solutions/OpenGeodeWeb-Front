import type { ComputedRef, Ref } from "vue";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FittingCrsList } from "@ogw_front/stores/crs_helpers/geographic_list";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { useCrsStore } from "@ogw_front/stores/crs";

interface CrsSelectorList {
  crsList: ComputedRef<CRS[]>;
  loading: Ref<boolean>;
  showAll: Ref<boolean>;
  canFilter: ComputedRef<boolean>;
  noneFits: ComputedRef<boolean>;
}

// The CRS listed by the selector: the ones fitting every given data, or the whole list
function useCrsSelectorList(
  geodeObjectType: () => GeodeObjectType,
  fittedDataIds: () => DataId[],
): CrsSelectorList {
  const crsStore = useCrsStore();
  const loading = ref(false);
  const showAll = ref(false);
  // Thousands of rows that are never mutated: no deep reactivity
  const lists = shallowRef<FittingCrsList>({ all: [], fitting: [] });
  const canFilter = ref(false);
  let lastRequest = 0;

  async function loadFitting(): Promise<FittingCrsList | undefined> {
    const dataIds = fittedDataIds();
    if (dataIds.length === 0) {
      return undefined;
    }
    const fittingLists = await crsStore.fittingCrsList(geodeObjectType(), dataIds);
    return fittingLists;
  }

  async function load(): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    loading.value = true;
    const fittingLists = await loadFitting();
    const all = fittingLists?.all ?? (await crsStore.geographicList(geodeObjectType()));
    // The data changed meanwhile: a newer request is running
    if (request !== lastRequest) {
      return;
    }
    lists.value = { all, fitting: fittingLists?.fitting ?? [] };
    canFilter.value = fittingLists !== undefined;
    loading.value = false;
  }

  // By content: the ids are a new array each time the live data are refreshed
  watch(
    () => fittedDataIds().join(","),
    async () => {
      await load();
    },
  );
  // Not awaited in setup: the table renders right away with its loader
  onMounted(async () => {
    await load();
  });

  const filtered = computed(() => canFilter.value && !showAll.value);
  return {
    crsList: computed(() => (filtered.value ? lists.value.fitting : lists.value.all)),
    loading,
    showAll,
    canFilter: computed(() => canFilter.value),
    noneFits: computed(() => filtered.value && lists.value.fitting.length === 0),
  };
}

export { useCrsSelectorList };
