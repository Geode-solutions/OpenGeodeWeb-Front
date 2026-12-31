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

// Whether the project CRS before the import only came from a chosen place. The store cannot tell once
// The data landed, as the project follows them: it was the CRS of the project if an older data uses it.
// Data landed since, by another import, do not count
function wasProvisional(
  projectCrs: CRS | undefined,
  existing: DataItem[],
  imported: DataItem[],
): boolean {
  const crsStore = useCrsStore();
  const project = projectCrs ?? crsStore.projectCrs;
  const { chosenArea } = crsStore;
  const [first] = imported;
  if (first === undefined || chosenArea?.automatic !== true || !sameCrs(chosenArea.crs, project)) {
    return false;
  }
  return !existing.some(
    (item) => sameCrs(item.crs, project) && (item.created_at ?? "") < (first.created_at ?? ""),
  );
}

// The project CRS before the import, else the current one; before any, the first one met
function referenceCrs(
  projectCrs: CRS | undefined,
  existing: DataItem[],
  imported: DataItem[],
): CRS | undefined {
  return (
    projectCrs ??
    useCrsStore().projectCrs ??
    (existing.find((item) => item.crs) ?? imported.find((item) => item.crs))?.crs
  );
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

// The first data replaces the CRS of the chosen place, and the others are converted to its CRS.
// Data without CRS stay as they are: their coordinates may be plausible in a CRS nobody picked
async function replaceProvisionalCrs(items: DataItem[], imported: DataItem[]): Promise<void> {
  const reference = oldestCrs(items);
  if (reference === undefined) {
    warnWithoutCrs(imported.filter((item) => !hasOnly1dCrs(item)));
    return;
  }
  // The project does not follow data in several CRSs on its own
  useCrsStore().setProjectCrs(reference);
  const { converted, failed, withoutCrs } = await convertImported(imported, reference);
  const code = formatCrsCode(reference);
  reportConversions(converted, failed, code);
  warnWithoutCrs(withoutCrs, code);
}

async function harmonize(ids: DataId[], projectCrs: CRS | undefined): Promise<void> {
  const items = byCreation(await useDataStore().allItems());
  const imported = items.filter((item) => ids.includes(item.data_id));
  const existing = items.filter((item) => !ids.includes(item.data_id));
  if (wasProvisional(projectCrs, existing, imported)) {
    await replaceProvisionalCrs(items, imported);
    return;
  }
  const reference = referenceCrs(projectCrs, existing, imported);
  if (reference === undefined) {
    return;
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
