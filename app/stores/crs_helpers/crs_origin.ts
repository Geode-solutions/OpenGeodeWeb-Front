import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { Ref } from "vue";
import { formatCrsCode } from "@ogw_front/utils/crs";

interface CrsOrigin {
  // The CRS last picked by hand, until another place is chosen: the project may follow the imported
  // Data to another one before they are converted
  pickedCrs: Ref<CRS | undefined>;
  // The CRS picked by the user
  setProjectCrs: (crs: CRS) => void;
  // The CRS of a chosen place
  setAutomaticCrs: (crs: CRS) => void;
  // Whether the CRS only came from a chosen place, even one replaced since: an import started before
  // Still names it
  isOnlyAutomatic: (crs: CRS) => boolean;
  // Another project: new, or opened with its chosen place
  resetOrigins: (chosen?: { crs: CRS; automatic: boolean }) => void;
}

// Who set the project CRS: the user, or a chosen place. Not saved in the project
function useCrsOrigin(projectCrs: Ref<CRS | undefined>): CrsOrigin {
  const pickedCrs = ref<CRS | undefined>(undefined);
  const automaticCodes = new Set<CRS["code"]>();

  function setProjectCrs(crs: CRS): void {
    automaticCodes.delete(formatCrsCode(crs));
    pickedCrs.value = crs;
    projectCrs.value = crs;
  }

  function setAutomaticCrs(crs: CRS): void {
    automaticCodes.add(formatCrsCode(crs));
    pickedCrs.value = undefined;
    projectCrs.value = crs;
  }

  function isOnlyAutomatic(crs: CRS): boolean {
    return automaticCodes.has(formatCrsCode(crs));
  }

  function resetOrigins(chosen?: { crs: CRS; automatic: boolean }): void {
    automaticCodes.clear();
    pickedCrs.value = undefined;
    if (chosen?.automatic === true) {
      automaticCodes.add(formatCrsCode(chosen.crs));
    }
  }

  return { pickedCrs, setProjectCrs, setAutomaticCrs, isOnlyAutomatic, resetOrigins };
}

export type { CrsOrigin };
export { useCrsOrigin };
