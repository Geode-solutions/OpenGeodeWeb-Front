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

async function setComponentLightViewables(
  modelId: ModelId,
  lightViewables: readonly Readonly<ComponentLightViewable>[],
): Promise<void> {
  await Promise.all(
    lightViewables.map(
      async ({ geode_id: geodeId, binary_light_viewable: binaryLightViewable }) => {
        await modelComponentsTable
          .where("[data_id+geode_id]")
          .equals([modelId, geodeId])
          .modify({ binary_light_viewable: binaryLightViewable });
      },
    ),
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
