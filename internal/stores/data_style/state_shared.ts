import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  StyleValues,
  ViewerStyle,
} from "./types";
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataStyleDb,
  sceneStyleDb,
} from "@ogw_internal/database/accessors";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { Observable as RxObservable } from "rxjs";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { liveQuery } from "dexie";
import merge from "lodash/merge";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useObservable } from "@vueuse/rxjs";

interface SharedState {
  styles: Ref<Record<DataId, ObjectStyle>>;
  modelComponentTypeStyles: Ref<Record<string, ModelComponentTypeStyle>>;
  componentStyles: Ref<Record<string, ModelComponentStyle>>;
  sceneStyle: Ref<ViewerStyle>;
  loadFromDatabase: () => Promise<void>;
  updateComponentStyleCache: (
    modelId: ModelId,
    componentId: ModelComponentId,
    styleValues: StyleValues,
  ) => void;
  bulkUpdateComponentStyleCache: (
    modelId: ModelId,
    componentStyleUpdates: readonly {
      readonly id_component: ModelComponentId;
      readonly values: StyleValues;
    }[],
  ) => void;
  bulkUpdateComponentStylesCache: (
    modelId: ModelId,
    componentIds: readonly ModelComponentId[],
    styleValues: StyleValues,
  ) => void;
  updateModelComponentTypeStyleCache: (
    modelId: ModelId,
    componentType: ModelComponentType,
    styleValues: StyleValues,
  ) => void;
  updateStyleCache: (objectId: DataId, styleValues: StyleValues) => void;
}

// oxlint-disable-next-line max-lines-per-function
function createSharedState(viewerId: ViewerId): SharedState {
  const dataStyleTable = dataStyleDb();
  const modelComponentDataStyleTable = componentDataStyleDb();
  const modelComponentTypeDataStyleTable = componentTypeDataStyleDb();

  // Dexie's `liveQuery` returns Dexie's own `Observable` type, structurally distinct
  // From rxjs's `Observable` that `useObservable` (from @vueuse/rxjs) expects, even
  // Though they're interoperable at runtime (both are plain subscribe-based streams).
  const dataStyleLiveQuery = liveQuery(async () => {
    const objectStyles = await dataStyleTable.where("viewer_id").equals(viewerId).toArray();
    const stylesByObjectId: Record<DataId, ObjectStyle> = {};
    for (const objectStyle of objectStyles) {
      stylesByObjectId[objectStyle.data_id] = objectStyle;
    }
    return stylesByObjectId;
  });

  const styles = useObservable<Record<DataId, ObjectStyle>, Record<DataId, ObjectStyle>>(
    // oxlint-disable-next-line no-unsafe-type-assertion
    dataStyleLiveQuery as unknown as RxObservable<Record<DataId, ObjectStyle>>,
    { initialValue: {} },
  ) as Ref<Record<DataId, ObjectStyle>>;

  const modelComponentTypeStyles = ref<Record<string, ModelComponentTypeStyle>>({});
  const componentStyles = ref<Record<string, ModelComponentStyle>>({});
  const sceneStyleTable = sceneStyleDb();
  const sceneStyle = ref<ViewerStyle>(getDefaultSceneStyle());

  async function loadFromDatabase(): Promise<void> {
    const [fetchedTypeStyles, fetchedComponentStyles, fetchedSceneStyle] = await Promise.all([
      modelComponentTypeDataStyleTable.where("viewer_id").equals(viewerId).toArray(),
      modelComponentDataStyleTable.where("viewer_id").equals(viewerId).toArray(),
      sceneStyleTable.get(viewerId),
    ]);
    sceneStyle.value = fetchedSceneStyle ?? getDefaultSceneStyle();
    const typeStylesMap: Record<string, ModelComponentTypeStyle> = {};
    for (const typeStyle of fetchedTypeStyles) {
      const cacheKey = `${typeStyle.id_model}_${typeStyle.type}`;
      typeStylesMap[cacheKey] = typeStyle;
    }
    modelComponentTypeStyles.value = typeStylesMap;

    const componentStylesMap: Record<string, ModelComponentStyle> = {};
    for (const componentStyle of fetchedComponentStyles) {
      const cacheKey = `${componentStyle.id_model}_${componentStyle.id_component}`;
      componentStylesMap[cacheKey] = componentStyle;
    }
    componentStyles.value = componentStylesMap;
  }

  void loadFromDatabase();

  function updateComponentStyleCache(
    modelId: ModelId,
    componentId: ModelComponentId,
    styleValues: StyleValues,
  ): void {
    const cacheKey = `${modelId}_${componentId}`;
    const existingStyle = componentStyles.value[cacheKey];
    if (existingStyle === undefined) {
      componentStyles.value[cacheKey] = merge(
        { id_model: modelId, id_component: componentId },
        styleValues,
      );
    } else {
      merge(existingStyle, styleValues);
    }
  }

  function bulkUpdateComponentStyleCache(
    modelId: ModelId,
    componentStyleUpdates: readonly {
      readonly id_component: ModelComponentId;
      readonly values: StyleValues;
    }[],
  ): void {
    const updatedComponentStyles = { ...componentStyles.value };
    for (const { id_component: componentId, values: styleValues } of componentStyleUpdates) {
      const cacheKey = `${modelId}_${componentId}`;
      const existingStyle = updatedComponentStyles[cacheKey];
      if (existingStyle === undefined) {
        updatedComponentStyles[cacheKey] = merge(
          { id_model: modelId, id_component: componentId },
          styleValues,
        );
      } else {
        updatedComponentStyles[cacheKey] = merge({}, existingStyle, styleValues);
      }
    }
    componentStyles.value = updatedComponentStyles;
  }

  function bulkUpdateComponentStylesCache(
    modelId: ModelId,
    componentIds: readonly ModelComponentId[],
    styleValues: StyleValues,
  ): void {
    const updatedComponentStyles = { ...componentStyles.value };
    for (const componentId of componentIds) {
      const cacheKey = `${modelId}_${componentId}`;
      const existingStyle = updatedComponentStyles[cacheKey];
      if (existingStyle === undefined) {
        updatedComponentStyles[cacheKey] = merge(
          { id_model: modelId, id_component: componentId },
          styleValues,
        );
      } else {
        updatedComponentStyles[cacheKey] = merge({}, existingStyle, styleValues);
      }
    }
    componentStyles.value = updatedComponentStyles;
  }

  function updateModelComponentTypeStyleCache(
    modelId: ModelId,
    componentType: ModelComponentType,
    styleValues: StyleValues,
  ): void {
    const cacheKey = `${modelId}_${componentType}`;
    modelComponentTypeStyles.value[cacheKey] ??= { id_model: modelId, type: componentType };
    merge(modelComponentTypeStyles.value[cacheKey], styleValues);
  }

  function updateStyleCache(objectId: DataId, styleValues: StyleValues): void {
    styles.value[objectId] ??= { data_id: objectId };
    merge(styles.value[objectId], styleValues);
  }

  return {
    styles,
    modelComponentTypeStyles,
    componentStyles,
    sceneStyle,
    loadFromDatabase,
    updateComponentStyleCache,
    bulkUpdateComponentStyleCache,
    bulkUpdateComponentStylesCache,
    updateModelComponentTypeStyleCache,
    updateStyleCache,
  };
}

// One state per viewer: the same data can be styled differently in two viewers
function getSharedState(viewerId: ViewerId): SharedState {
  return runInViewerScope(viewerId, "dataStyleShared", () => createSharedState(viewerId));
}
export { getSharedState };
export type { SharedState };
