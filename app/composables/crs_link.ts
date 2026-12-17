import type { ComputedRef } from "vue";
import type { CrsItem } from "@ogw_front/stores/data";
import { isLocalWire } from "@ogw_front/utils/wire";
import { sameCrsState } from "@ogw_front/utils/crs";
import { useCrsStore } from "@ogw_front/stores/crs";

// Data offered by "Apply also to": only data in the same CRS state can share the frame or the CRS of the item.
// A wire or a well without 3D position has no CRS to change: linking one would fail the whole request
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
        !isLocalWire(other),
    );
  });
}

export { useCrsLinkCandidates };
