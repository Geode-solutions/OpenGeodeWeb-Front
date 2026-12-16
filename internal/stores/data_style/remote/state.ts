import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  StyleValues,
} from "./types";
import { type SharedState, getSharedState } from "./state_shared";
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataStyleDb,
  sceneStyleDb,
} from "@ogw_internal/database/accessors";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import merge from "lodash/merge";

interface DataStyleStateApi extends SharedState {
  getStyle: (objectId: DataId) => ObjectStyle;
  getComponentStyle: (modelId: ModelId, componentId: ModelComponentId) => ModelComponentStyle;
  getModelComponentTypeRemoteStyle: (
    modelId: ModelId,
    componentType: ModelComponentType,
  ) => ModelComponentTypeStyle;
  mutateStyle: (objectId: DataId, styleValues: StyleValues) => Promise<DataId>;
  objectVisibility: ComputedRef<(objectId: DataId) => boolean | undefined>;
  selectedObjects: ComputedRef<DataId[]>;
  removeDataStyle: (dataId: DataId) => Promise<void>;
  clear: () => Promise<void>;
}

function withoutModel<Style extends { id_model: ModelId }>(
  styles: Record<string, Style>,
  modelId: ModelId,
): Record<string, Style> {
  return Object.fromEntries(
    Object.entries(styles).filter(([, style]) => style.id_model !== modelId),
  );
}

// oxlint-disable-next-line max-lines-per-function
export function useRemoteDataStyleState(viewerId: ViewerId): DataStyleStateApi {
  const dataStyleTable = dataStyleDb();
  const modelComponentDataStyleTable = componentDataStyleDb();
  const modelComponentTypeDataStyleTable = componentTypeDataStyleDb();

  const state = getSharedState(viewerId);
  const { styles, modelComponentTypeStyles, componentStyles } = state;

  const objectVisibility = computed(() => (objectId: DataId): boolean | undefined => {
    const style = styles.value[objectId];
    if (style !== undefined) {
      return style.visibility;
    }
    return false;
  });

  const selectedObjects = computed((): DataId[] => {
    const visibleObjectIds: DataId[] = [];
    for (const [objectId, objectStyle] of Object.entries(styles.value)) {
      if (objectStyle.visibility === true) {
        visibleObjectIds.push(objectId);
      }
    }
    return visibleObjectIds;
  });

  function getStyle(objectId: DataId): ObjectStyle {
    const style = styles.value[objectId];
    if (style === undefined) {
      return { data_id: objectId };
    }
    return { ...toRaw(style) };
  }

  async function mutateStyle(objectId: DataId, styleValues: StyleValues): Promise<DataId> {
    state.updateStyleCache(objectId, styleValues);
    const currentStyle = getStyle(objectId);
    merge(currentStyle, styleValues);
    await dataStyleTable.put(
      structuredClone({ ...toRaw(currentStyle), data_id: objectId, viewer_id: viewerId }),
    );
    return objectId;
  }

  function getComponentStyle(modelId: ModelId, componentId: ModelComponentId): ModelComponentStyle {
    const cacheKey = `${modelId}_${componentId}`;
    return merge({ coloring: {} }, componentStyles.value[cacheKey]);
  }

  function getModelComponentTypeRemoteStyle(
    modelId: ModelId,
    componentType: ModelComponentType,
  ): ModelComponentTypeStyle {
    const cacheKey = `${modelId}_${componentType}`;
    return merge({ coloring: {} }, modelComponentTypeStyles.value[cacheKey]);
  }

  // The styles of a removed data: its own, and those of its components when it is a model
  async function removeDataStyle(dataId: DataId): Promise<void> {
    Reflect.deleteProperty(styles.value, dataId);
    componentStyles.value = withoutModel(componentStyles.value, dataId);
    modelComponentTypeStyles.value = withoutModel(modelComponentTypeStyles.value, dataId);
    await Promise.all([
      dataStyleTable.delete([viewerId, dataId]),
      modelComponentDataStyleTable
        .where("[viewer_id+id_model]")
        .equals([viewerId, dataId])
        .delete(),
      modelComponentTypeDataStyleTable
        .where("[viewer_id+id_model]")
        .equals([viewerId, dataId])
        .delete(),
    ]);
  }

  // Deletes the styles of this viewer only: the other viewers keep theirs
  async function clear(): Promise<void> {
    await Promise.all([
      dataStyleTable.where("viewer_id").equals(viewerId).delete(),
      modelComponentDataStyleTable.where("viewer_id").equals(viewerId).delete(),
      modelComponentTypeDataStyleTable.where("viewer_id").equals(viewerId).delete(),
      sceneStyleDb().delete(viewerId),
    ]);
    styles.value = {};
    modelComponentTypeStyles.value = {};
    componentStyles.value = {};
    state.sceneStyle.value = getDefaultSceneStyle();
  }

  return {
    ...state,
    getStyle,
    getComponentStyle,
    getModelComponentTypeRemoteStyle,
    mutateStyle,
    objectVisibility,
    selectedObjects,
    removeDataStyle,
    clear,
  };
}
