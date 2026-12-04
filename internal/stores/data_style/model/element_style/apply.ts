import type { ElementStyle, ElementStyleConfig, ElementStyleMutation } from "./types";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { groupBy } from "@ogw_internal/stores/data_style/model/component_style";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import type { useElementAttributeSetters } from "./attribute_setters";
import type { useElementStyleGetters } from "./getters";
import type { useElementStyleSetters } from "./setters";

interface ElementStyleApply {
  mutateStyled: (modelId: ModelId, values: ElementStyle) => Promise<void>;
  applyStyle: (modelId: ModelId) => Promise<void>;
}

interface ElementStyleApplySource {
  getters: ReturnType<typeof useElementStyleGetters>;
  mutateElement: ElementStyleMutation;
  setters: ReturnType<typeof useElementStyleSetters>;
  attributeSetters: ReturnType<typeof useElementAttributeSetters>;
}

// Only components with an explicit element style are styled, the others follow the model element style
export function useElementStyleApply(
  { viewerId, type, element, sizeKey }: ElementStyleConfig,
  { getters, mutateElement, setters, attributeSetters }: ElementStyleApplySource,
): ElementStyleApply {
  const dataStore = useDataStore();
  const dataStyleState = useDataStyleState(viewerId);

  async function styledComponentIds(modelId: ModelId): Promise<ModelComponentId[]> {
    const componentIds = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (dataStyleState.getModelComponentTypeStyle(modelId, type)[element] !== undefined) {
      return componentIds;
    }
    return componentIds.filter(
      (componentId) =>
        dataStyleState.getComponentStyle(modelId, componentId)[element] !== undefined,
    );
  }

  // The model element routes override every component, so the explicit element styles follow
  async function mutateStyled(modelId: ModelId, values: ElementStyle): Promise<void> {
    const componentIds = await styledComponentIds(modelId);
    if (componentIds.length > 0) {
      await mutateElement(modelId, componentIds, values);
    }
  }

  async function applyStyle(modelId: ModelId): Promise<void> {
    const componentIds = await styledComponentIds(modelId);
    function style(componentId?: ModelComponentId): ElementStyle {
      return getters.style(modelId, componentId);
    }
    await Promise.all([
      ...groupBy(componentIds, (id) => String(style(id).visibility)).map(async (ids) => {
        await setters.setVisibility(modelId, ids, getters.visibility(modelId, ids[0]));
      }),
      ...groupBy(componentIds, (id) => String(style(id)[sizeKey])).map(async (ids) => {
        await setters.setSize(modelId, ids, getters.size(modelId, ids[0]));
      }),
      ...groupBy(componentIds, (id) => JSON.stringify(style(id).coloring)).map(async (ids) => {
        await attributeSetters.setActiveColoring(
          modelId,
          ids,
          getters.activeColoring(modelId, ids[0]),
        );
      }),
    ]);
  }

  return { mutateStyled, applyStyle };
}
