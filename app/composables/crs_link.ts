import type { ComputedRef, Ref } from "vue";
import { hasOnly1dCrs, sameCrsState } from "@ogw_front/utils/crs";
import type { CrsItem } from "@ogw_front/stores/data";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { useCrsStore } from "@ogw_front/stores/crs";

// Data offered by "Apply also to": only data in the same CRS state can share the frame or the CRS of the item.
// A data with 1D CRSs only cannot be georeferenced: linking one would fail the whole request
function useCrsLinkCandidates(
  item: () => Pick<CrsItem, "data_id" | "crs"> | undefined,
): ComputedRef<CrsItem[]> {
  const crsStore = useCrsStore();
  return computed(() => {
    const current = item();
    if (!current) {
      return [];
    }
    return crsStore.crsItems.filter(
      (other) =>
        other.data_id !== current.data_id &&
        sameCrsState(other.crs, current.crs) &&
        !hasOnly1dCrs(other),
    );
  });
}

interface FittedDataOptions {
  item: Ref<Pick<CrsItem, "data_id"> | undefined>;
  mode: Ref<"assign" | "convert" | "align">;
  scope: Ref<"all" | "one">;
  isGeographic: Ref<boolean>;
  linkCandidates: Ref<CrsItem[]>;
}

// Data whose coordinates the offered CRS must fit: the item to assign its first CRS, and its linked data when they
// Are assigned too
function useFittedDataIds({
  item,
  mode,
  scope,
  isGeographic,
  linkCandidates,
}: FittedDataOptions): ComputedRef<DataId[]> {
  return computed(() => {
    if (!item.value || mode.value !== "assign" || isGeographic.value) {
      return [];
    }
    const linked = scope.value === "all" ? linkCandidates.value : [];
    return [item.value.data_id, ...linked.map(({ data_id }) => data_id)];
  });
}

export { useCrsLinkCandidates, useFittedDataIds };
