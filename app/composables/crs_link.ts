import type { ComputedRef } from "vue";
import type { CrsItem } from "@ogw_front/stores/data";
import { hasOnly1dCrs } from "@ogw_front/utils/crs_display";
import { sameCrsState } from "@ogw_front/utils/crs";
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

export { useCrsLinkCandidates };
