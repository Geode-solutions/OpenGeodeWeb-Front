import {
  getComponentLightViewables,
  getComponentTypes,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import { getLightViewable, setLightViewable } from "@ogw_internal/stores/data/light_viewable";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import { MESH_COMPONENT_TYPES } from "@ogw_front/utils/default_styles/constants";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { PartId } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { displayedCrs } from "@ogw_front/utils/crs";
import { entryStyler } from "./entry_styler";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";

interface RefineOptions {
  isInScene: (dataId: DataId) => boolean;
  rebuild: (dataId: DataId) => Promise<void>;
}

// The latest request of each data, in each viewer: an older answer must not replace a newer geometry.
// Tokens only grow, so a data forgotten then asked again never meets one of its old tokens
const requestTokens = new Map<ViewerId, Map<DataId, number>>();
let lastToken = 0;

function viewerTokens(viewerId: ViewerId): Map<DataId, number> {
  let tokens = requestTokens.get(viewerId);
  if (!tokens) {
    tokens = new Map();
    requestTokens.set(viewerId, tokens);
  }
  return tokens;
}

function nextToken(viewerId: ViewerId, dataId: DataId): number {
  lastToken += 1;
  viewerTokens(viewerId).set(dataId, lastToken);
  return lastToken;
}

// The light viewables are shared by the viewers: one request per data, whatever the number of viewers
// Showing it. Each viewer waits for it, then rebuilds its own scene actor
interface PendingDetail {
  request: number;
  stored: Promise<boolean>;
}
const pendingDetails = new Map<DataId, PendingDetail>();
let lastDetailRequest = 0;

// False if the request was dropped meanwhile (its geometry moved): nothing is stored then
async function requestDetail(dataId: DataId, request: number): Promise<boolean> {
  function isCurrent(): boolean {
    return pendingDetails.get(dataId)?.request === request;
  }
  try {
    const response = await useBackStore().request({
      schema: back_schemas.opengeodeweb_back.light_viewable,
      params: { id: dataId },
    });
    if (!isCurrent()) {
      return false;
    }
    if (response.mesh_components) {
      await setComponentLightViewables(dataId, response.mesh_components);
    } else if (response.binary_light_viewable !== undefined) {
      await setLightViewable(dataId, response.binary_light_viewable);
    }
    return true;
  } finally {
    if (isCurrent()) {
      pendingDetails.delete(dataId);
    }
  }
}

// Resolves once the detail is stored: a request already pending for the data is shared
async function fetchDetail(dataId: DataId): Promise<boolean> {
  let pending = pendingDetails.get(dataId);
  if (!pending) {
    lastDetailRequest += 1;
    const request = lastDetailRequest;
    pending = { request, stored: requestDetail(dataId, request) };
    pendingDetails.set(dataId, pending);
  }
  const stored = await pending.stored;
  return stored;
}

// A detail is being fetched for the data, e.g. for a viewer duplicated meanwhile to wait for it too
function isDetailPending(dataId: DataId): boolean {
  return pendingDetails.has(dataId);
}

// A pending answer for dataId in the viewer is ignored, e.g. once its geometry moved.
// The pending request is dropped too: a later refine asks the back again
function cancelRefine(viewerId: ViewerId, dataId: DataId): void {
  nextToken(viewerId, dataId);
  pendingDetails.delete(dataId);
}

// A data out of the scene of the viewer: its pending answer is ignored and its token dropped
function forgetRefine(viewerId: ViewerId, dataId: DataId): void {
  const tokens = requestTokens.get(viewerId);
  tokens?.delete(dataId);
  if (tokens?.size === 0) {
    requestTokens.delete(viewerId);
  }
}

// The light viewables to build the scene actor from: the stored detail, else the bounding box
async function lightViewablesOf(
  dataId: DataId,
  isModelItem: boolean,
): Promise<Record<PartId, LightViewable>> {
  if (isModelItem) {
    const components = await getComponentLightViewables(dataId);
    if (Object.keys(components).length > 0) {
      return components;
    }
  }
  const binaryLightViewable = await getLightViewable(dataId);
  if (binaryLightViewable === undefined) {
    return {};
  }
  return { [dataId]: binaryLightViewable };
}

// A mesh has no components to type
async function componentTypesOf(
  dataId: DataId,
  isModelItem: boolean,
): Promise<Record<ModelComponentId, ModelComponentType>> {
  if (!isModelItem) {
    return {};
  }
  const types = await getComponentTypes(dataId);
  return types;
}

// The parts are drawn in this order, and the last one shows where they coincide: a block lies on its surfaces, and
// Hides them as in the viewer
function sortedByType(
  lightViewables: Readonly<Record<PartId, LightViewable>>,
  types: Readonly<Record<ModelComponentId, ModelComponentType>>,
): Record<PartId, LightViewable> {
  function rank(partId: PartId): number {
    return MESH_COMPONENT_TYPES.indexOf(types[partId] ?? "");
  }
  return Object.fromEntries(
    Object.entries(lightViewables).toSorted(([first], [second]) => rank(first) - rank(second)),
  );
}

interface EntrySources {
  lightViewables: Record<PartId, LightViewable>;
  hidden: Set<PartId>;
  isModel: boolean;
  // The type of each component of a model, to style its part
  types: Record<ModelComponentId, ModelComponentType>;
  // The CRS the data is shown in: its parts hold the points of one CRS, and the others as arrays
  displayedCrs?: NonNullable<ReturnType<typeof displayedCrs>>;
}

// One light viewable per part (the stored detail of each model component, else the item's own),
// The components already hidden by their style, and the component types
async function entrySourcesOf(viewerId: ViewerId, dataId: DataId): Promise<EntrySources> {
  const dataStore = useDataStore();
  const isViewable = await dataStore.fetchIsViewable(dataId);
  if (!isViewable) {
    return { lightViewables: {}, hidden: new Set(), isModel: false, types: {} };
  }
  const dataItem = await dataStore.item(dataId);
  const isModelItem = isModel(dataItem);
  const [lightViewables, hidden, types] = await Promise.all([
    lightViewablesOf(dataId, isModelItem),
    entryStyler(viewerId).hiddenComponentIds(dataId),
    componentTypesOf(dataId, isModelItem),
  ]);
  const sources: EntrySources = {
    lightViewables: sortedByType(lightViewables, types),
    hidden,
    isModel: isModelItem,
    types,
  };
  const shown = displayedCrs(dataItem);
  if (shown !== undefined) {
    sources.displayedCrs = shown;
  }
  return sources;
}

// Waits for the simplified light viewable, shared by the viewers, then rebuilds the scene actor of the viewer
async function refineSceneItem(
  viewerId: ViewerId,
  dataId: DataId,
  { isInScene, rebuild }: RefineOptions,
): Promise<void> {
  const token = nextToken(viewerId, dataId);
  const stored = await fetchDetail(dataId);
  // Cancelled meanwhile, e.g. a CRS change started: its bounding box stays
  if (!stored || requestTokens.get(viewerId)?.get(dataId) !== token || !isInScene(dataId)) {
    return;
  }
  await rebuild(dataId);
}

export {
  cancelRefine,
  entrySourcesOf,
  forgetRefine,
  isDetailPending,
  lightViewablesOf,
  refineSceneItem,
};
export type { EntrySources };
