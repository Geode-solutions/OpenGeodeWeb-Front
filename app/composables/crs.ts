import type { AssignResponse, PlausibleEntry } from "@ogw_front/composables/crs_assign";
import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { formatCrsCode, sameCrs } from "@ogw_front/utils/crs";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { LightViewable } from "@ogw_front/types/data";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { clearComponentLightViewables } from "@ogw_internal/stores/data/model/light_viewables";
import { isWireType } from "@ogw_front/utils/wire";
import { reloadObject } from "@ogw_front/utils/reload_object";
import { setLightViewable } from "@ogw_internal/stores/data/light_viewable";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

type DataItemId = DataItem["data_id"];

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

// What the back returns for a data whose coordinates it moved
interface MovedData {
  binary_light_viewable?: LightViewable;
  crs?: CRS;
  default_crs?: DefaultCRS;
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
  changeProjectCrs: (crs: CRS) => Promise<void>;
  setActiveCrs: (dataId: DataItemId, dimension: number, crsName: string) => Promise<void>;
  followProject: (entries: PlausibleEntry[], project?: CRS) => Promise<void>;
}

// Converting or aligning rewrites the data coordinates: the viewer object is reloaded and the camera moved to it
async function refresh(
  item: Pick<DataItem, "data_id">,
  { binary_light_viewable, crs, default_crs }: MovedData,
  focus = true,
): Promise<void> {
  // The local actor is rebuilt from the stored light viewable: store the moved one first.
  // The previous detail no longer matches the geometry: dropped, then asked again
  const dataStore = useDataStore();
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.cancelRefine(item.data_id);
  await clearComponentLightViewables(item.data_id);
  await setLightViewable(item.data_id, binary_light_viewable);
  // The reload registers the data again, which shows a wire or a well in its default CRS
  if (default_crs !== undefined) {
    await dataStore.updateItem(item.data_id, { default_crs });
  }
  await reloadObject(item.data_id, { rebuildActor: true });
  // Only then the CRS: a basemap built for the new CRS reads the data bounds from the actors,
  // Which must no longer hold the previous coordinates
  await dataStore.updateItem(item.data_id, { crs });
  if (focus) {
    await hybridViewerStore.focusCameraOnObject(item.data_id);
  }
  const refined = hybridViewerStore.trackRefine(async () => {
    await hybridViewerStore.refineItem(item.data_id);
  });
  // A failed detail leaves the bounding box shown; the back store reports the error
  // oxlint-disable-next-line promise/prefer-await-to-then -- fire-and-forget: the CRS change does not wait for the detail.
  refined.catch(() => undefined);
}

// Each reload rebuilds an actor: one after another, then the camera moves once on the item
async function refreshLinked(
  linked: (MovedData & { id: DataItem["data_id"] })[] | undefined,
): Promise<void> {
  for (const entry of linked ?? []) {
    // oxlint-disable-next-line no-await-in-loop
    await refresh({ data_id: entry.id }, entry, false);
  }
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

// Assigning only relabels the coordinates: nothing to reload, the stored CRS follows the back.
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
  for (const { id, crs: assigned } of [
    { id: item.data_id, ...response },
    ...(response.linked ?? []),
  ]) {
    if (assigned !== undefined) {
      // oxlint-disable-next-line no-await-in-loop
      await useDataStore().updateItem(id, { crs: assigned });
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

// Activating the CRS the data is shown in moves its points: reloaded like a conversion.
// Any other one only changes the default CRS. The project CRS is left as it is: they may differ
async function setActiveCrs(dataId: DataItemId, dimension: number, crsName: string): Promise<void> {
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.crs.set_active,
    params: { id: dataId, dimension, crs_name: crsName },
  });
  if (response.binary_light_viewable !== undefined) {
    await refresh({ data_id: dataId }, response, false);
    return;
  }
  await useDataStore().updateItem(dataId, { default_crs: response.default_crs });
}

// One request moves every georeferenced data, from its own CRS: all or nothing.
// Data without CRS are assigned afterwards, by useProjectCrs().adoptProjectCrs.
// The project CRS only changes once the back accepted the conversion
async function changeProjectCrs(crs: CRS): Promise<void> {
  const crsStore = useCrsStore();
  const items = crsStore.crsItems;
  const moved = items.filter((item) => item.crs !== undefined && !sameCrs(item.crs, crs));
  // Wires and wells cannot change CRS yet: they would fail the whole request
  const [first, ...linkedItems] = moved.filter((item) => !isWireType(item.geode_object_type));
  if (first !== undefined) {
    await convertCrs(first, crs, { focus: false, linkedItems });
  }
  crsStore.setProjectCrs(crs);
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
    crsStore.setProjectCrs(project);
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
  return { assignCrs, convertCrs, alignCrs, changeProjectCrs, setActiveCrs, followProject };
}

export type { Alignment, AssignCrsOptions, ConvertCrsOptions, CrsPoint };
export { useCrs };
