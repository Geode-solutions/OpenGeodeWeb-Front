import {
  type AssignResponse,
  type PlausibleEntry,
  storeAssigned,
} from "@ogw_front/composables/crs_assign";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { displayCrs, refresh, refreshLinked } from "@ogw_front/composables/crs_refresh";
import { formatCrsCode, sameCrs } from "@ogw_front/utils/crs";
import { moveChosenArea, startChoice } from "@ogw_front/composables/choose_location";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

interface CrsPoint {
  x: Coordinate;
  y: Coordinate;
  // Source points only: picked on the displayed data rather than typed
  picked?: boolean;
}

interface Alignment {
  sourcePoints: CrsPoint[];
  targetPoints: CrsPoint[];
  // Data sharing the local frame of the aligned item: aligned in the same request
  linkedItems?: Pick<DataItem, "data_id">[];
}

// How an assignment treats the data sharing the local frame of the assigned item
interface AssignCrsOptions {
  linkedItems?: Pick<DataItem, "data_id">[];
  onlyPlausible?: boolean;
}

// Whether a conversion moves the camera, and the data converted in the same request
interface ConvertCrsOptions {
  focus?: boolean;
  linkedItems?: Pick<DataItem, "data_id">[];
}

interface UseCrsReturn {
  assignCrs: (
    item: Pick<DataItem, "data_id">,
    crs: CRS,
    options?: AssignCrsOptions,
  ) => Promise<AssignResponse>;
  convertCrs: (
    item: Pick<DataItem, "data_id">,
    crs: CRS,
    options?: ConvertCrsOptions,
  ) => Promise<void>;
  alignCrs: (item: DataItem, crs: CRS, alignment: Alignment) => Promise<void>;
  changeProjectCrs: (crs: CRS) => Promise<boolean>;
  setActiveCrs: (dataId: DataId, dimension: number, crsName: string) => Promise<void>;
  followProject: (entries: PlausibleEntry[], project?: CRS) => Promise<void>;
}

async function convertCrs(
  item: Pick<DataItem, "data_id">,
  crs: CRS,
  { focus = true, linkedItems = [] }: ConvertCrsOptions = {},
): Promise<void> {
  const linkedIds = linkedItems.map(({ data_id }) => data_id);
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.crs.convert_geographic,
    params: { id: item.data_id, ...(linkedIds.length > 0 && { linked_ids: linkedIds }), ...crs },
  });
  await refreshLinked(response.linked);
  await refresh(item, response, focus);
}

// With onlyPlausible, data whose coordinates miss the CRS area are left as they are
async function assignCrs(
  item: Pick<DataItem, "data_id">,
  crs: CRS,
  { linkedItems = [], onlyPlausible = false }: AssignCrsOptions = {},
): Promise<AssignResponse> {
  const linkedIds = linkedItems.map(({ data_id }) => data_id);
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.crs.assign_geographic,
    params: {
      id: item.data_id,
      ...(linkedIds.length > 0 && { linked_ids: linkedIds }),
      ...(onlyPlausible && { only_plausible: true }),
      ...crs,
    },
  });
  for (const { id, crs: assignedCrs, default_crs, binary_light_viewable } of [
    { id: item.data_id, ...response },
    ...(response.linked ?? []),
  ]) {
    if (assignedCrs !== undefined) {
      // oxlint-disable-next-line no-await-in-loop
      await storeAssigned({ data_id: id, crs: assignedCrs, default_crs, binary_light_viewable });
    }
  }
  return response;
}

async function alignCrs(
  item: DataItem,
  crs: CRS,
  { sourcePoints, targetPoints, linkedItems = [] }: Alignment,
): Promise<void> {
  const linkedIds = linkedItems.map(({ data_id }) => data_id);
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.crs.align,
    params: {
      id: item.data_id,
      source_points: sourcePoints,
      target_points: targetPoints,
      ...(linkedIds.length > 0 && { linked_ids: linkedIds }),
      ...crs,
    },
  });
  await refreshLinked(response.linked);
  await refresh(item, response);
}

// The activated CRS of any dimension is the one the data is shown in, kept with the project.
// The project CRS is left as it is: they may differ
async function setActiveCrs(dataId: DataId, dimension: number, crsName: string): Promise<void> {
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.crs.set_active,
    params: { id: dataId, dimension, crs_name: crsName },
  });
  // Activating a 3D or 2D CRS may change the default one, which tells whether it can be georeferenced
  await useDataStore().updateItem(dataId, { default_crs: response.default_crs });
  await displayCrs(dataId, { name: crsName, dimension });
}

// One request moves every georeferenced data, from its own CRS: all or nothing.
// Data without CRS are assigned afterwards, by useProjectCrs().adoptProjectCrs.
// The project CRS only changes once the back accepted the conversion.
// Returns false when a newer choice, or another project, overtook this one: the CRS is abandoned
async function changeProjectCrs(crs: CRS): Promise<boolean> {
  // Before the conversion: the project may be replaced while it runs
  const isLatest = startChoice();
  const crsStore = useCrsStore();
  const items = crsStore.crsItems;
  const moved = items.filter((item) => item.crs !== undefined && !sameCrs(item.crs, crs));
  const [first, ...linkedItems] = moved;
  if (first !== undefined) {
    await convertCrs(first, crs, { focus: false, linkedItems });
  }
  const applied = isLatest() && (await moveChosenArea(crs, isLatest));
  if (applied) {
    crsStore.setProjectCrs(crs);
  }
  return applied;
}

// Data placed in another CRS than the project are converted to it, in one request.
// The project may already have followed them: callers pass the project CRS taken before.
// A refused conversion keeps their CRS and the project one: the warning points to their dialog
async function followProject(
  entries: PlausibleEntry[],
  project: CRS | undefined = useCrsStore().projectCrs,
): Promise<void> {
  const crsStore = useCrsStore();
  if (project === undefined) {
    return;
  }
  const moved = entries.filter((entry) => !sameCrs(entry.crs, project));
  const [first, ...linkedItems] = moved;
  if (first === undefined) {
    return;
  }
  try {
    await convertCrs(first, project, { focus: false, linkedItems });
  } catch {
    crsStore.projectCrs = project;
    const names = moved.map(({ name }) => name).join(", ");
    const warning = `Cannot convert ${names} to ${formatCrsCode(project)}. Check its CRS (Assign) or georeference it.`;
    if (moved.length === 1) {
      useFeedbackStore().add_warning(warning, {
        label: "Edit CRS",
        onClick: (): void => {
          crsStore.requestCrsEdit(first.data_id);
        },
      });
    } else {
      useFeedbackStore().add_warning(warning);
    }
  }
}

function useCrs(): UseCrsReturn {
  return {
    assignCrs,
    convertCrs,
    alignCrs,
    changeProjectCrs,
    setActiveCrs,
    followProject,
  };
}

export type { Alignment, AssignCrsOptions, ConvertCrsOptions, CrsPoint };
export { useCrs };
