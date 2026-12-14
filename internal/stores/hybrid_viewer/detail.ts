import {
  getComponentLightViewables,
  getComponentTypes,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import { getLightViewable, setLightViewable } from "@ogw_internal/stores/data/light_viewable";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { PartId } from "./vtk_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { entryStyler } from "./entry_styler";
import { isModel } from "@ogw_front/utils/viewer_object_type";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { wireDisplayedCrsName } from "@ogw_front/utils/wire";

interface RefineOptions {
  isInScene: (dataId: DataId) => boolean;
  rebuild: (dataId: DataId) => Promise<void>;
}

// The latest request of each data: an older answer must not replace a newer geometry.
// Tokens only grow, so a data forgotten then asked again never meets one of its old tokens
const requestTokens = new Map<DataId, number>();
let lastToken = 0;

function nextToken(dataId: DataId): number {
  lastToken += 1;
  requestTokens.set(dataId, lastToken);
  return lastToken;
}

// A pending answer for dataId is ignored, e.g. once its geometry moved
function cancelRefine(dataId: DataId): void {
  nextToken(dataId);
}

// A data out of the scene: its pending answer is ignored and its token dropped
function forgetRefine(dataId: DataId): void {
  requestTokens.delete(dataId);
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

interface EntrySources {
  lightViewables: Record<PartId, LightViewable>;
  hidden: Set<PartId>;
  isModel: boolean;
  // The type of each component of a model, to style its part
  types: Record<ModelComponentId, ModelComponentType>;
  // A wire or a well shown in a 3D CRS: its parts hold native 1D points, the 3D ones are in this CRS
  crsName?: string;
}

// One light viewable per part (the stored detail of each model component, else the item's own),
// The components already hidden by their style, and the component types
async function entrySourcesOf(dataId: DataId): Promise<EntrySources> {
  const dataStore = useDataStore();
  const isViewable = await dataStore.fetchIsViewable(dataId);
  if (!isViewable) {
    return { lightViewables: {}, hidden: new Set(), isModel: false, types: {} };
  }
  const dataItem = await dataStore.item(dataId);
  const isModelItem = isModel(dataItem);
  const [lightViewables, hidden, types] = await Promise.all([
    lightViewablesOf(dataId, isModelItem),
    entryStyler().hiddenComponentIds(dataId),
    componentTypesOf(dataId, isModelItem),
  ]);
  const sources: EntrySources = { lightViewables, hidden, isModel: isModelItem, types };
  const crsName = wireDisplayedCrsName(dataItem);
  if (crsName !== undefined) {
    sources.crsName = crsName;
  }
  return sources;
}

// Asks the back for the simplified light viewable, stores it and rebuilds the scene actor
async function refineSceneItem(
  dataId: DataId,
  { isInScene, rebuild }: RefineOptions,
): Promise<void> {
  const token = nextToken(dataId);
  function isCurrent(): boolean {
    return requestTokens.get(dataId) === token && isInScene(dataId);
  }
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.light_viewable,
    params: { id: dataId },
  });
  if (!isCurrent()) {
    return;
  }
  if (response.mesh_components) {
    await setComponentLightViewables(dataId, response.mesh_components);
  } else if (response.binary_light_viewable !== undefined) {
    await setLightViewable(dataId, response.binary_light_viewable);
  }
  // Cancelled while stored, e.g. a CRS change started: its bounding box stays
  if (!isCurrent()) {
    return;
  }
  await rebuild(dataId);
}

export { cancelRefine, entrySourcesOf, forgetRefine, lightViewablesOf, refineSceneItem };
export type { EntrySources };
