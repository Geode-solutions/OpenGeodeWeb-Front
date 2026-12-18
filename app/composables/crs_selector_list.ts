import type { ComputedRef, Ref } from "vue";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { useCrsStore } from "@ogw_front/stores/crs";

interface CrsSelectorList {
  crsList: ComputedRef<CRS[]>;
  loading: Ref<boolean>;
  showAll: Ref<boolean>;
  canFilter: Readonly<Ref<boolean>>;
  noneFits: ComputedRef<boolean>;
}

// The CRS fitting every given data, undefined when there is no data to check
async function loadFitting(
  geodeObjectType: GeodeObjectType,
  dataIds: DataId[],
): Promise<CRS[] | undefined> {
  if (dataIds.length === 0) {
    return undefined;
  }
  const crsStore = useCrsStore();
  const fittingList = await crsStore.fittingCrsList(geodeObjectType, dataIds);
  return fittingList;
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
  const all = shallowRef<CRS[]>([]);
  const fitting = shallowRef<CRS[]>([]);
  // The data can be checked: the fitting CRS are known
  const canFilter = ref(false);
  let lastRequest = 0;

  async function load(): Promise<void> {
    lastRequest += 1;
    const request = lastRequest;
    loading.value = true;
    // The whole list is cached by the store: only the fitting CRS are asked each time
    const [allList, fittingList] = await Promise.all([
      crsStore.geographicList(geodeObjectType()),
      loadFitting(geodeObjectType(), fittedDataIds()),
    ]);
    // The data changed meanwhile: a newer request is running
    if (request !== lastRequest) {
      return;
    }
    all.value = allList;
    fitting.value = fittingList ?? [];
    canFilter.value = fittingList !== undefined;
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
    crsList: computed(() => (filtered.value ? fitting.value : all.value)),
    loading,
    showAll,
    canFilter: readonly(canFilter),
    noneFits: computed(() => filtered.value && fitting.value.length === 0),
  };
}

export { useCrsSelectorList };
