import type { ModelColorMode, ModelColorSchema } from "./common_schemas";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import {
  useModelComponentsPerComponentStyleMutation,
  useModelComponentsStyleMutation,
} from "./common_mutations";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ResponseOf } from "@ogw_shared/utils/types.js";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

function isModelColorMode(value: ColoringType): value is ModelColorMode {
  return value === "constant" || value === "random";
}

interface UseModelTypeColorReturn {
  setModelTypeColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    schema: ModelColorSchema,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
}

interface ColorMutations {
  mutateComponentStyles: ReturnType<
    typeof useModelComponentsStyleMutation
  >["mutateComponentStyles"];
  bulkMutateComponentStylesPerComponent: ReturnType<
    typeof useModelComponentsPerComponentStyleMutation
  >["bulkMutateComponentStylesPerComponent"];
}

interface ColorRequest {
  modelId: ModelId;
  componentIds: ModelComponentId[];
  color: ColorRGBA | undefined;
  activeColoring: ModelColorMode;
}

function constantColoring(color: ColorRGBA | undefined): StyleValues {
  return { coloring: { constant: color } };
}

// Stores the colors the viewer applied, the constant one or one per component otherwise, and shows them in the light view
function colorResponseFunction(
  hybridViewerStore: ReturnType<typeof useHybridViewerStore>,
  mutations: Readonly<ColorMutations>,
  { modelId, componentIds, color, activeColoring }: Readonly<ColorRequest>,
): (response: ResponseOf<ModelColorSchema>) => Promise<void> {
  return async ({ colors }) => {
    if (activeColoring === "constant") {
      if (color) {
        hybridViewerStore.setComponentsColors(
          modelId,
          Object.fromEntries(componentIds.map((componentId) => [componentId, color])),
        );
      }
      await mutations.mutateComponentStyles(modelId, componentIds, constantColoring(color));
      return;
    }
    if (colors.length === 0) {
      return;
    }
    hybridViewerStore.setComponentsColors(
      modelId,
      Object.fromEntries(
        colors.map((componentColor) => [componentColor.geode_id, componentColor.color]),
      ),
    );
    await mutations.bulkMutateComponentStylesPerComponent(
      modelId,
      colors.map((componentColor) => ({
        id_component: componentColor.geode_id,
        values: constantColoring(componentColor.color),
      })),
    );
  };
}

function useModelTypeColor(): UseModelTypeColorReturn {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const hybridViewerStore = useHybridViewerStore();
  const mutations: ColorMutations = {
    ...useModelComponentsStyleMutation(),
    ...useModelComponentsPerComponentStyleMutation(),
  };
  async function setModelTypeColor(
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    schema: ModelColorSchema,
    activeColoring = "constant",
    collectionId?: GeodeId,
  ): Promise<unknown> {
    if (!componentIds?.length) {
      return undefined;
    }
    const viewerIds = await dataStore.getMeshComponentsViewerIds(modelId, componentIds);
    if (!viewerIds?.length) {
      return undefined;
    }
    if (activeColoring === "constant") {
      await mutations.mutateComponentStyles(modelId, componentIds, constantColoring(color));
    }
    if (!isModelColorMode(activeColoring)) {
      throw new Error(`Unknown model color mode: ${activeColoring}`);
    }
    const params = {
      id: modelId,
      block_ids: viewerIds,
      color_mode: activeColoring,
      collection_id: collectionId,
      ...(activeColoring === "constant" && { color }),
    };
    return viewerStore.request(
      { schema, params },
      {
        response_function: colorResponseFunction(hybridViewerStore, mutations, {
          modelId,
          componentIds,
          color,
          activeColoring,
        }),
      },
    );
  }

  return { setModelTypeColor };
}

export { useModelTypeColor };
