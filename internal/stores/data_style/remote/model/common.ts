import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import {
  type ComponentStyleUpdate,
  useRemoteModelComponentStyleMutations,
  useRemoteModelComponentsPerComponentStyleMutation,
  useRemoteModelComponentsStyleMutation,
} from "./common_mutations";
import type { ModelColorSchema, ModelVisibilitySchema } from "./common_schemas";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useRemoteModelTypeColor } from "./common_color";
import { useRemoteModelTypeVisibility } from "./common_visibility";

interface UseModelCommonStyleReturn {
  mutateComponentStyle: (
    modelId: ModelId,
    componentId: ModelComponentId,
    values: StyleValues,
  ) => Promise<unknown>;
  mutateModelComponentTypeRemoteStyle: (
    modelId: ModelId,
    type: ModelComponentType,
    values: StyleValues,
  ) => Promise<void>;
  mutateComponentStyles: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    values: StyleValues,
  ) => Promise<void>;
  bulkMutateComponentStylesPerComponent: (
    modelId: ModelId,
    componentUpdates: ComponentStyleUpdate[],
  ) => Promise<void>;
  setModelTypeRemoteColor: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    color: ColorRGBA | undefined,
    schema: ModelColorSchema,
    activeColoring?: ColoringType,
    collectionId?: GeodeId,
  ) => Promise<unknown>;
  setModelTypeRemoteVisibility: (
    modelId: ModelId,
    componentIds: ModelComponentId[],
    visibility: Visibility,
    schema: ModelVisibilitySchema,
  ) => Promise<unknown>;
}

export function useRemoteModelCommonStyle(viewerId: ViewerId): UseModelCommonStyleReturn {
  const { mutateComponentStyle, mutateModelComponentTypeRemoteStyle } =
    useRemoteModelComponentStyleMutations(viewerId);
  const { mutateComponentStyles } = useRemoteModelComponentsStyleMutation(viewerId);
  const { bulkMutateComponentStylesPerComponent } =
    useRemoteModelComponentsPerComponentStyleMutation(viewerId);
  const { setModelTypeRemoteColor } = useRemoteModelTypeColor(viewerId);
  const { setModelTypeRemoteVisibility } = useRemoteModelTypeVisibility(viewerId);
  return {
    mutateComponentStyle,
    mutateModelComponentTypeRemoteStyle,
    mutateComponentStyles,
    bulkMutateComponentStylesPerComponent,
    setModelTypeRemoteColor,
    setModelTypeRemoteVisibility,
  };
}
