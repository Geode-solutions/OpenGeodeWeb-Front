import {
  getComponentLightViewables,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import type { PartId } from "./vtk_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";

interface RefineOptions {
  isInScene: (dataId: DataId) => boolean;
  rebuild: (dataId: DataId) => Promise<void>;
}

// The latest request of each data: an older answer must not replace a newer geometry
const requestTokens = new Map<DataId, number>();

function nextToken(dataId: DataId): number {
  const token = (requestTokens.get(dataId) ?? 0) + 1;
  requestTokens.set(dataId, token);
  return token;
}

// A pending answer for dataId is ignored, e.g. once its geometry moved
function cancelRefine(dataId: DataId): void {
  nextToken(dataId);
}

// The light viewables to build the scene actor from: the stored detail, else the bounding box
async function lightViewablesOf(dataId: DataId): Promise<Record<PartId, LightViewable>> {
  const item = await useDataStore().item(dataId);
  if (item.viewer_object_type === "model") {
    const components = await getComponentLightViewables(dataId);
    if (Object.keys(components).length > 0) {
      return components;
    }
  }
  if (item.binary_light_viewable === undefined) {
    return {};
  }
  return { [dataId]: item.binary_light_viewable };
}

// Asks the back for the simplified light viewable, stores it and rebuilds the scene actor
async function refineSceneItem(
  dataId: DataId,
  { isInScene, rebuild }: RefineOptions,
): Promise<void> {
  const token = nextToken(dataId);
  const response = await useBackStore().request({
    schema: back_schemas.opengeodeweb_back.light_viewable,
    params: { id: dataId },
  });
  if (requestTokens.get(dataId) !== token || !isInScene(dataId)) {
    return;
  }
  if (response.mesh_components) {
    await setComponentLightViewables(dataId, response.mesh_components);
  } else if (response.binary_light_viewable !== undefined) {
    await useDataStore().updateItem(dataId, {
      binary_light_viewable: response.binary_light_viewable,
    });
  }
  await rebuild(dataId);
}

export { cancelRefine, lightViewablesOf, refineSceneItem };
