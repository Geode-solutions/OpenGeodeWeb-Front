import type { GeodeIdentified, ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { MESH_COMPONENT_TYPES } from "@ogw_front/utils/default_styles";
import type { ModelComponentType } from "@ogw_front/types/model";
import { useDataStore } from "@ogw_front/stores/data";

// The four per-component-type style composables (Surface/Line/Block/Corner) each expose a different, large set of methods (color, visibility, per-attribute-kind getters/setters...). This module only cares about looking a handful of them up dynamically by name, so a precise structural type for componentStyleFunctions isn't worth modelling here; `any` keeps the dynamic dispatch table honest about that.
// oxlint-disable-next-line no-explicit-any
type ComponentStyleFunctions = Record<"Surface" | "Line" | "Block" | "Corner", any>;

interface ModelComponent extends GeodeIdentified {
  type: ModelComponentType;
}

async function callComponentStyleFunction(
  // oxlint-disable-next-line no-explicit-any
  target: any,
  method: string,
  ...args: unknown[]
): Promise<unknown> {
  // oxlint-disable-next-line no-unsafe-call, no-unsafe-member-access, no-unsafe-argument, no-unsafe-assignment -- ComponentStyleFunctions is deliberately dynamically typed; see comment above.
  const result = await target[method](...args);
  return result;
}

async function getModelComponentsRemoteMap(modelId: ModelId): Promise<{
  allComponents: ModelComponent[];
  componentsMap: Record<ModelComponentId, ModelComponent>;
}> {
  const dataStore = useDataStore();
  const results = await Promise.all(
    MESH_COMPONENT_TYPES.map(async (type) => {
      const geodeIds = await dataStore.getMeshComponentGeodeIds(modelId, type);
      return geodeIds.map((geode_id): ModelComponent => ({
        geode_id,
        type,
      }));
    }),
  );
  const allComponents = results.flat();
  return {
    allComponents,
    componentsMap: Object.fromEntries(
      allComponents.map((component): [ModelComponentId, ModelComponent] => [
        component.geode_id,
        component,
      ]),
    ),
  };
}
const COMPONENT_TYPE_NAMES = ["Block", "Surface", "Line", "Corner"] as const;
type ComponentTypeName = (typeof COMPONENT_TYPE_NAMES)[number];

const DISPATCH_METHODS: Partial<Record<string, Record<ComponentTypeName, string>>> = {
  Visibility: {
    Block: "setModelBlocksRemoteVisibility",
    Surface: "setModelSurfacesRemoteVisibility",
    Line: "setModelLinesRemoteVisibility",
    Corner: "setModelCornersRemoteVisibility",
  },
  Color: {
    Block: "setModelBlocksRemoteColor",
    Surface: "setModelSurfacesRemoteColor",
    Line: "setModelLinesRemoteColor",
    Corner: "setModelCornersRemoteColor",
  },
};

function groupIdsByComponentType(
  componentIds: ModelComponentId[],
  componentsMap: Record<ModelComponentId, ModelComponent>,
): Record<ComponentTypeName, ModelComponentId[]> {
  const idsByComponent: Record<ComponentTypeName, ModelComponentId[]> = {
    Block: [],
    Surface: [],
    Line: [],
    Corner: [],
  };
  for (const id of componentIds) {
    const type = componentsMap[id]?.type;
    if (type !== undefined && type in idsByComponent) {
      (idsByComponent as Record<string, ModelComponentId[]>)[type]?.push(id);
    }
  }
  return idsByComponent;
}

async function dispatchToComponentTypes(
  modelId: ModelId,
  componentIds: ModelComponentId[],
  action: string,
  { componentStyleFunctions }: { componentStyleFunctions: ComponentStyleFunctions },
  ...args: unknown[]
): Promise<unknown[]> {
  const { componentsMap } = await getModelComponentsRemoteMap(modelId);
  const idsByComponent = groupIdsByComponentType(componentIds, componentsMap);
  const methods = DISPATCH_METHODS[action];
  if (methods === undefined) {
    return [];
  }
  const promises = COMPONENT_TYPE_NAMES.filter((type) => idsByComponent[type].length > 0).map(
    async (type) => {
      const result = await callComponentStyleFunction(
        componentStyleFunctions[type],
        methods[type],
        modelId,
        idsByComponent[type],
        ...args,
      );
      return result;
    },
  );
  return Promise.all(promises);
}
export { getModelComponentsRemoteMap, dispatchToComponentTypes };
export type { ComponentStyleFunctions };
