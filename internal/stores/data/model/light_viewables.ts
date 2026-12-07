import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { LightViewable } from "@ogw_front/types/data";
import type { ModelComponentRecord } from "@ogw_internal/database/tables/model_components";
import type { ModelComponentType } from "@ogw_front/types/model";
import { modelComponentsDb } from "@ogw_internal/database/accessors.js";

interface ComponentLightViewable {
  geode_id: ModelComponentId;
  binary_light_viewable: LightViewable;
}

const modelComponentsTable = modelComponentsDb();

async function getComponentLightViewables(
  modelId: ModelId,
): Promise<Record<ModelComponentId, LightViewable>> {
  const components: ModelComponentRecord[] = await modelComponentsTable
    .where("data_id")
    .equals(modelId)
    .toArray();
  const lightViewables: Record<ModelComponentId, LightViewable> = {};
  for (const { geode_id: geodeId, binary_light_viewable: binaryLightViewable } of components) {
    if (binaryLightViewable !== undefined) {
      lightViewables[geodeId] = binaryLightViewable;
    }
  }
  return lightViewables;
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

// One write for every component: a write per component would queue the reads of the components (e.g. a
// Visibility change) behind all of them, and re-run their live queries once per component
async function setComponentLightViewables(
  modelId: ModelId,
  lightViewables: readonly Readonly<ComponentLightViewable>[],
): Promise<void> {
  await modelComponentsTable.bulkUpdate(
    lightViewables.map(({ geode_id: geodeId, binary_light_viewable: binaryLightViewable }) => ({
      key: [modelId, geodeId],
      changes: { binary_light_viewable: binaryLightViewable },
    })),
  );
}

async function clearComponentLightViewables(modelId: ModelId): Promise<void> {
  await modelComponentsTable
    .where("data_id")
    .equals(modelId)
    .modify((component: ModelComponentRecord) => {
      Reflect.deleteProperty(component, "binary_light_viewable");
    });
}

export {
  clearComponentLightViewables,
  getComponentLightViewables,
  getComponentTypes,
  setComponentLightViewables,
};
export type { ComponentLightViewable };
