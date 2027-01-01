import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";

// The data that were online topographies, in their own store: the CRS store reads it, and the topography store reads
// The CRS store. They cover a bit more than the area they were downloaded for, so they do not count in it
const useAddedTopographiesStore = defineStore("added_topographies", () => {
  const ids = ref<DataId[]>([]);

  function isAdded(id: DataId): boolean {
    return ids.value.includes(id);
  }

  return { ids, isAdded };
});

export { useAddedTopographiesStore };
