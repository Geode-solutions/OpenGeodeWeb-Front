import {
  type AssignResponse,
  buildAssignedEntries,
  useImplausibleWarning,
  useOpenCrsAlignment,
} from "@ogw_front/composables/crs_assign";
import { type CrsItem, type DataItem, useDataStore } from "@ogw_front/stores/data";
import { formatCrsCode, hasOnly1dCrs, oldestCrs, sameCrs } from "@ogw_front/utils/crs";
import {
  names,
  reportConversions,
  warnWithoutCrs,
} from "@ogw_front/composables/project_crs_feedback";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// Shared by every instance: a batch is harmonized once the previous one is done
let queue: Promise<void> = Promise.resolve();

function byCreation(items: DataItem[]): DataItem[] {
  return items.toSorted((left, right) =>
    (left.created_at ?? "").localeCompare(right.created_at ?? ""),
  );
}

// A failed batch must not block the next ones
async function settled(promise: Promise<void>): Promise<void> {
  try {
    await promise;
  } catch {
    // The failure is reported by the caller of the batch
  }
}

// The automatic CRS of a chosen place is only a default until a data uses it. Data landed since the
// Import, by another one, do not count
function isUnusedDefault(crs: CRS, existing: DataItem[], imported: DataItem[]): boolean {
  const landed = imported[0]?.created_at ?? "";
  return (
    useCrsStore().isOnlyAutomatic(crs) &&
    !existing.some((item) => sameCrs(item.crs, crs) && (item.created_at ?? "") < landed)
  );
}

// The project CRS before the import. When it was only a default, the current state decides: the CRS
// Picked by hand meanwhile, else the one the project follows. Undefined when the project has none of its own
function ownCrs(
  projectCrs: CRS | undefined,
  existing: DataItem[],
  imported: DataItem[],
): CRS | undefined {
  const crsStore = useCrsStore();
  if (projectCrs !== undefined && !isUnusedDefault(projectCrs, existing, imported)) {
    return projectCrs;
  }
  // Picked after the default: the project may already follow the imported data
  const current =
    projectCrs === undefined ? crsStore.projectCrs : (crsStore.pickedCrs ?? crsStore.projectCrs);
  return current === undefined || isUnusedDefault(current, existing, imported)
    ? undefined
    : current;
}

async function convertImported(
  imported: DataItem[],
  reference: CRS,
): Promise<{ converted: DataItem[]; failed: DataItem[]; withoutCrs: DataItem[] }> {
  const converted: DataItem[] = [];
  const failed: DataItem[] = [];
  const withoutCrs: DataItem[] = [];
  // Conversions reload the viewer object: one at a time
  // oxlint-disable no-await-in-loop
  for (const item of imported) {
    // With 1D CRSs only: no geographic CRS to change nor to ask for
    if (hasOnly1dCrs(item)) {
      continue;
    }
    if (item.crs === undefined) {
      withoutCrs.push(item);
    } else if (!sameCrs(item.crs, reference)) {
      try {
        await useCrs().convertCrs(item, reference, { focus: false });
        converted.push(item);
      } catch {
        failed.push(item);
      }
    }
  }
  // oxlint-enable no-await-in-loop
  return { converted, failed, withoutCrs };
}

// The request feedback already shows the error: the caller falls back to the warning
async function requestAssign(
  first: CrsItem,
  linkedItems: CrsItem[],
  reference: CRS,
): Promise<AssignResponse | undefined> {
  try {
    return await useCrs().assignCrs(first, reference, { linkedItems, onlyPlausible: true });
  } catch {
    return undefined;
  }
}

// One request for all of them: data that cannot hold a CRS, like grids, are left out by the back.
// Data with 1D CRSs only are left out here: nothing to warn about
async function assignProjectCrs(candidates: CrsItem[], reference: CRS): Promise<void> {
  const withoutCrs = candidates.filter((item) => !hasOnly1dCrs(item));
  const [first, ...linkedItems] = withoutCrs;
  if (first === undefined) {
    return;
  }
  const code = formatCrsCode(reference);
  const response = await requestAssign(first, linkedItems, reference);
  if (response === undefined) {
    warnWithoutCrs(withoutCrs, code);
    return;
  }
  const entries = buildAssignedEntries(first, linkedItems, response);
  const assigned = entries.filter((entry) => entry.crs !== undefined);
  if (assigned.length > 0) {
    useFeedbackStore().add_success(`${code} assigned: ${names(assigned)}`);
  }
  useImplausibleWarning(useOpenCrsAlignment())(
    entries.filter((entry) => entry.implausible === true && entry.crs === undefined),
    reference,
    undefined,
  );
}

// No data has a CRS. A project with only the one of a chosen place asks for theirs; a project without any
// Stays in local coordinates, as its data
function askForCrs(imported: DataItem[]): void {
  if (useCrsStore().projectCrs !== undefined) {
    warnWithoutCrs(imported.filter((item) => !hasOnly1dCrs(item)));
  }
}

async function harmonize(ids: DataId[], projectCrs: CRS | undefined): Promise<void> {
  const items = byCreation(await useDataStore().allItems());
  const imported = items.filter((item) => ids.includes(item.data_id));
  const existing = items.filter((item) => !ids.includes(item.data_id));
  if (imported.length === 0) {
    return;
  }
  const own = ownCrs(projectCrs, existing, imported);
  // Without a CRS of its own, the project takes the one of its first data
  const reference = own ?? oldestCrs(items);
  if (reference === undefined) {
    askForCrs(imported);
    return;
  }
  if (own === undefined) {
    // The project does not follow data in several CRSs on its own
    useCrsStore().projectCrs = reference;
  }
  const { converted, failed, withoutCrs } = await convertImported(imported, reference);
  const code = formatCrsCode(reference);
  reportConversions(converted, failed, code);
  await assignProjectCrs(withoutCrs, reference);
}

async function harmonizeAfter(
  previous: Promise<void>,
  ids: DataId[],
  projectCrs: CRS | undefined,
): Promise<void> {
  await previous;
  await harmonize(ids, projectCrs);
}

// ProjectCrs: the project CRS taken before the data landed, as the project follows them
async function harmonizeImportedCrs(ids: DataId[], projectCrs?: CRS): Promise<void> {
  if (ids.length === 0) {
    return;
  }
  const run = harmonizeAfter(queue, ids, projectCrs);
  queue = settled(run);
  await run;
}

// A project CRS chosen after the import: the data without CRS take it too, when they fit it
async function adoptProjectCrs(crs: CRS): Promise<void> {
  await assignProjectCrs(
    useCrsStore().crsItems.filter((item) => item.crs === undefined),
    crs,
  );
}

// Imported data in another CRS than the project is converted to it.
// Data without CRS take the project CRS when their coordinates fit it.
// Others are likely in a local frame: the warning leads to their georeferencing.
// The automatic CRS of a chosen place is only a default: no data is converted nor assigned to it
function useProjectCrs(): {
  harmonizeImportedCrs: (ids: DataId[], projectCrs?: CRS) => Promise<void>;
  adoptProjectCrs: (crs: CRS) => Promise<void>;
} {
  return { harmonizeImportedCrs, adoptProjectCrs };
}

export { useProjectCrs };
