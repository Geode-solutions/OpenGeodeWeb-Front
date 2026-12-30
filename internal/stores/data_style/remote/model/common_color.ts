import type { ModelColorMode, ModelColorSchema } from "./common_schemas";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import {
  useRemoteModelComponentStyleMutations,
  useRemoteModelComponentsPerComponentStyleMutation,
  useRemoteModelComponentsStyleMutation,
} from "./common_mutations";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ResponseOf } from "@ogw_shared/utils/types.js";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useLightModelTypeColor } from "@ogw_internal/stores/data_style/light/model/common_color";
import { useLightRestyle } from "@ogw_internal/stores/data_style/light/restyle";
import { useViewerStore } from "@ogw_front/stores/viewer";

function isModelColorMode(value: ColoringType): value is ModelColorMode {
  return value === "constant" || value === "random";
}

interface UseModelTypeColorReturn {
  setModelTypeRemoteColor: (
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
    typeof useRemoteModelComponentsStyleMutation
  >["mutateComponentStyles"];
  bulkMutateComponentStylesPerComponent: ReturnType<
    typeof useRemoteModelComponentsPerComponentStyleMutation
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
  lightModelTypeColor: ReturnType<typeof useLightModelTypeColor> &
    ReturnType<typeof useLightRestyle>,
  mutations: Readonly<ColorMutations>,
  { modelId, componentIds, color, activeColoring }: Readonly<ColorRequest>,
): (response: ResponseOf<ModelColorSchema>) => Promise<void> {
  return async ({ colors }) => {
    if (activeColoring === "constant") {
      if (color) {
        lightModelTypeColor.setModelComponentsLightColor(modelId, componentIds, color);
      }
      await mutations.mutateComponentStyles(modelId, componentIds, constantColoring(color));
      // Back to the constant coloring with no color given: the light view shows the stored one
      if (!color) {
        lightModelTypeColor.restyleLightItem(modelId);
      }
      return;
    }
    if (colors.length === 0) {
      return;
    }
    lightModelTypeColor.setModelComponentsLightColors(modelId, colors);
    await mutations.bulkMutateComponentStylesPerComponent(
      modelId,
      colors.map((componentColor) => ({
        id_component: componentColor.geode_id,
        values: constantColoring(componentColor.color),
      })),
    );
  };
}

// The type style is updated too when every component of the type is targeted: the menu of the type shows it
function useConstantColorMutation(
  viewerId: ViewerId,
): (
  modelId: ModelId,
  componentIds: ModelComponentId[],
  color: ColorRGBA | undefined,
) => Promise<void> {
  const dataStore = useDataStore();
  const { mutateComponentStyles } = useRemoteModelComponentsStyleMutation(viewerId);
  const { mutateModelComponentTypeRemoteStyle } = useRemoteModelComponentStyleMutations(viewerId);

  return async (modelId, componentIds, color) => {
    await mutateComponentStyles(modelId, componentIds, constantColoring(color));
    const [firstId] = componentIds;
    if (!color || firstId === undefined) {
      return;
    }
    const type = await dataStore.meshComponentType(modelId, firstId);
    if (type === undefined) {
      return;
    }
    const totalIds = await dataStore.getMeshComponentGeodeIds(modelId, type);
    if (componentIds.length === totalIds.length) {
      await mutateModelComponentTypeRemoteStyle(modelId, type, constantColoring(color));
    }
  };
}

function useRemoteModelTypeColor(viewerId: ViewerId): UseModelTypeColorReturn {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const lightModelTypeColor = { ...useLightModelTypeColor(viewerId), ...useLightRestyle(viewerId) };
  const mutations: ColorMutations = {
    ...useRemoteModelComponentsStyleMutation(viewerId),
    ...useRemoteModelComponentsPerComponentStyleMutation(viewerId),
  };
  const mutateConstantColor = useConstantColorMutation(viewerId);
  async function setModelTypeRemoteColor(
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
    const blockIds = await dataStore.getMeshComponentsBlockIds(modelId, componentIds);
    if (!blockIds?.length) {
      return undefined;
    }
    if (activeColoring === "constant") {
      await mutateConstantColor(modelId, componentIds, color);
    }
    if (!isModelColorMode(activeColoring)) {
      throw new Error(`Unknown model color mode: ${activeColoring}`);
    }
    const params = {
      viewer_id: viewerId,
      id: modelId,
      block_ids: blockIds,
      color_mode: activeColoring,
      collection_id: collectionId,
      ...(activeColoring === "constant" && { color }),
    };
    return viewerStore.request(
      { schema, params },
      {
        response_function: colorResponseFunction(lightModelTypeColor, mutations, {
          modelId,
          componentIds,
          color,
          activeColoring,
        }),
      },
    );
  }

  return { setModelTypeRemoteColor };
}

export { useRemoteModelTypeColor };
