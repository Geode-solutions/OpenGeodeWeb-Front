import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { IMPLICIT_ATTRIBUTE_NAME, isImplicitModelType } from "@ogw_front/utils/implicit_model";
import { IMPLICIT_COLORMAP } from "@ogw_front/utils/colormap";
import type { StyleValues } from "@ogw_internal/stores/data_style/types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { consola } from "consola";
import { fetchAttributeRange } from "@ogw_front/utils/attribute_range";
import { getAttributeRange } from "@ogw_front/utils/attributes";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import type { useModelBlocksStyle } from "./blocks";
import type { useModelSurfacesStyle } from "./surfaces";

interface ImplicitComponentTarget {
  getIds: (modelId: ModelId) => Promise<ModelComponentId[]>;
  mutateTypeColoring: (modelId: ModelId, values: StyleValues) => Promise<void>;
  mutateColoring: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: StyleValues,
  ) => Promise<void>;
}

function buildImplicitColoring(minimum: number, maximum: number): StyleValues {
  return {
    active: "vertex",
    vertex: {
      name: IMPLICIT_ATTRIBUTE_NAME,
      item: 0,
      storedConfigs: {
        [IMPLICIT_ATTRIBUTE_NAME]: {
          lastItem: 0,
          0: {
            minimum,
            maximum,
            colorMap: IMPLICIT_COLORMAP,
            no_data_color: DEFAULT_NO_DATA_COLOR,
          },
        },
      },
    },
  };
}

function candidateTargetsFor(
  geodeObjectType: GeodeObjectType,
  modelBlocksStyle: ReturnType<typeof useModelBlocksStyle>,
  modelSurfacesStyle: ReturnType<typeof useModelSurfacesStyle>,
): ImplicitComponentTarget[] {
  const dataStore = useDataStore();
  const blockTarget: ImplicitComponentTarget = {
    getIds: dataStore.getBlocksGeodeIds,
    mutateTypeColoring: modelBlocksStyle.mutateModelBlocksTypeColoring,
    mutateColoring: modelBlocksStyle.mutateModelBlocksColoring,
  };
  const surfaceTarget: ImplicitComponentTarget = {
    getIds: dataStore.getSurfacesGeodeIds,
    mutateTypeColoring: modelSurfacesStyle.mutateModelSurfacesTypeColoring,
    mutateColoring: modelSurfacesStyle.mutateModelSurfacesColoring,
  };
  if (geodeObjectType === "ImplicitStructuralModel") {
    return [blockTarget, surfaceTarget];
  }
  return [surfaceTarget];
}

async function hasImplicitAttribute(
  backStore: ReturnType<typeof useBackStore>,
  namesSchema: (typeof back_schemas.opengeodeweb_back)["model_component_vertex_attribute_names"],
  modelId: ModelId,
  componentIds: ModelComponentId[],
): Promise<boolean> {
  const { attributes } = await backStore.request({
    schema: namesSchema,
    params: { id: modelId, component_ids: componentIds },
  });
  return attributes.some((attribute) => attribute.attribute_name === IMPLICIT_ATTRIBUTE_NAME);
}

async function applyImplicitTarget(
  backStore: ReturnType<typeof useBackStore>,
  modelId: ModelId,
  target: ImplicitComponentTarget,
): Promise<boolean> {
  const backSchemas = back_schemas.opengeodeweb_back;
  const componentIds = await target.getIds(modelId);
  if (componentIds.length === 0) {
    return false;
  }
  const hasAttribute = await hasImplicitAttribute(
    backStore,
    backSchemas.model_component_vertex_attribute_names,
    modelId,
    componentIds,
  );
  if (!hasAttribute) {
    return false;
  }
  const rangeInfo = await fetchAttributeRange(
    backSchemas.model_component_vertex_attribute_range,
    { id: modelId, component_ids: componentIds },
    IMPLICIT_ATTRIBUTE_NAME,
  );
  const { min, max } = getAttributeRange(rangeInfo, 0);
  const coloring = buildImplicitColoring(min, max);
  await Promise.all([
    target.mutateTypeColoring(modelId, coloring),
    target.mutateColoring(modelId, componentIds, coloring),
  ]);
  return true;
}

// Activates geode_implicit_attribute with the implicit colormap on the implicit model's components
function useImplicitModelDefaultStyle(
  modelBlocksStyle: ReturnType<typeof useModelBlocksStyle>,
  modelSurfacesStyle: ReturnType<typeof useModelSurfacesStyle>,
): (modelId: ModelId, geodeObjectType: GeodeObjectType) => Promise<void> {
  const backStore = useBackStore();

  return async (modelId: ModelId, geodeObjectType: GeodeObjectType): Promise<void> => {
    if (!isImplicitModelType(geodeObjectType)) {
      return;
    }
    try {
      const targets = candidateTargetsFor(geodeObjectType, modelBlocksStyle, modelSurfacesStyle);
      for (const target of targets) {
        // oxlint-disable-next-line no-await-in-loop -- stop at the primary component type carrying the implicit attribute.
        if (await applyImplicitTarget(backStore, modelId, target)) {
          return;
        }
      }
    } catch (error) {
      consola.warn(`Unable to activate implicit attribute style on model ${modelId}:`, error);
    }
  };
}

export { useImplicitModelDefaultStyle };
