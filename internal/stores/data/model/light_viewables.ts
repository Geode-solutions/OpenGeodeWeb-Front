import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import {
  modelComponentLightViewablesDb,
  modelComponentsDb,
} from "@ogw_internal/database/accessors.js";
import type { LightViewable } from "@ogw_front/types/data";
import type { ModelComponentLightViewableRecord } from "@ogw_internal/database/tables/model_component_light_viewables";
import type { ModelComponentRecord } from "@ogw_internal/database/tables/model_components";
import type { ModelComponentType } from "@ogw_front/types/model";
import { modelComponentLightViewablesOf } from "@ogw_internal/database/queries.js";

interface ComponentLightViewable {
  geode_id: ModelComponentId;
  binary_light_viewable: LightViewable;
}

const modelComponentsTable = modelComponentsDb();
const lightViewablesTable = modelComponentLightViewablesDb();

async function getComponentLightViewables(
  modelId: ModelId,
): Promise<Record<ModelComponentId, LightViewable>> {
  const records: ModelComponentLightViewableRecord[] =
    await modelComponentLightViewablesOf(modelId).toArray();
  return Object.fromEntries(
    records.map(({ geode_id: geodeId, binary_light_viewable: binaryLightViewable }) => [
      geodeId,
      binaryLightViewable,
    ]),
  );
}

// The type of each component of a model, to style its light viewable
async function getComponentTypes(
  modelId: ModelId,
): Promise<Record<ModelComponentId, ModelComponentType>> {
  const components: ModelComponentRecord[] = await modelComponentsTable
    .where("data_id")
    .equals(modelId)
    .toArray();
  return Object.fromEntries(components.map((component) => [component.geode_id, component.type]));
}

// One write for every component: a write per component would re-run the live queries of the light
// Viewables once per component
async function setComponentLightViewables(
  modelId: ModelId,
  lightViewables: readonly Readonly<ComponentLightViewable>[],
): Promise<void> {
  await lightViewablesTable.bulkPut(
    lightViewables.map(({ geode_id: geodeId, binary_light_viewable: binaryLightViewable }) => ({
      data_id: modelId,
      geode_id: geodeId,
      binary_light_viewable: binaryLightViewable,
    })),
  );
}

async function clearComponentLightViewables(modelId: ModelId): Promise<void> {
  await modelComponentLightViewablesOf(modelId).delete();
}

export {
  clearComponentLightViewables,
  getComponentLightViewables,
  getComponentTypes,
  setComponentLightViewables,
};
export type { ComponentLightViewable };
