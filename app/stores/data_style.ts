import { type LegacyDataId, fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import type {
  ModelComponentStyle,
  ModelComponentTypeStyle,
  ObjectStyle,
  SceneStyle,
  ViewerId,
} from "@ogw_internal/stores/data_style/types";
import {
  componentDataStyleDb,
  componentTypeDataStyleDb,
  dataStyleDb,
  sceneStyleDb,
  writeTransaction,
} from "@ogw_internal/database/accessors.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { forViewerType } from "@ogw_internal/stores/data_style/viewer_type";
import { getDefaultStyle } from "@ogw_front/utils/default_styles";
import { useAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/time_step";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useImageStyle } from "@ogw_internal/stores/data_style/image/index";
import { useMeshStyle } from "@ogw_internal/stores/data_style/mesh/index";
import { useModelStyle } from "@ogw_internal/stores/data_style/model/index";
import { useSceneStyle } from "@ogw_internal/stores/data_style/scene";

interface DataStyleSnapshot {
  // Projects saved before data_id existed hold their styles with an `id`
  readonly styles: Record<DataId, LegacyDataId<ObjectStyle> | ObjectStyle>;
  readonly componentStyles: Record<string, ModelComponentStyle>;
  // Projects saved before the styles by component type (2026-04) have none
  readonly modelComponentTypeStyles?: Record<string, ModelComponentTypeStyle>;
  readonly sceneStyle?: SceneStyle;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// The rows of a viewer are saved without its id: the snapshot key names the viewer, and an import writes them under
// The importing viewer
function withoutViewerId<Row extends object>(row: Row): Row {
  const copy = { ...toRaw(row) };
  Reflect.deleteProperty(copy, "viewer_id");
  return copy;
}

function rowsWithoutViewerId<Row extends object>(rows: Record<string, Row>): Record<string, Row> {
  return Object.fromEntries(
    Object.entries(toRaw(rows)).map(([key, row]) => [key, withoutViewerId(row)]),
  );
}

interface DataStyleStoreActions {
  addDataStyle: (dataId: DataId, geodeObjectType: GeodeObjectType) => Promise<void>;
  applyDefaultStyle: (dataId: DataId) => Promise<unknown[]>;
  setVisibility: (dataId: DataId, visibility: Visibility) => Promise<unknown>;
  exportStores: () => DataStyleSnapshot;
  importStores: (snapshot: DataStyleSnapshot) => Promise<void>;
  applyAllStylesFromState: () => Promise<void>;
}

type DataStyleStoreSetup = DataStyleStoreActions &
  ReturnType<typeof useDataStyleState> &
  ReturnType<typeof useAttributeTimeStepStyle> &
  ReturnType<typeof useImageStyle> &
  ReturnType<typeof useMeshStyle> &
  ReturnType<typeof useModelStyle> &
  ReturnType<typeof useSceneStyle>;

// oxlint-disable-next-line max-lines-per-function
function setupDataStyleStore(viewerId: ViewerId): DataStyleStoreSetup {
  const dataStyleState = useDataStyleState(viewerId);
  const imageStyleStore = useImageStyle(viewerId);
  const meshStyleStore = useMeshStyle(viewerId);
  const modelStyleStore = useModelStyle(viewerId);
  const sceneStyleStore = useSceneStyle(viewerId);
  const attributeTimeStepStyle = useAttributeTimeStepStyle(viewerId);
  const dataStyleTable = dataStyleDb();
  // Keyed by [id_model, type] and [id_model, id_component]
  const componentTypeDataStyleTable = componentTypeDataStyleDb();
  const componentDataStyleTable = componentDataStyleDb();

  async function addDataStyle(dataId: DataId, geodeObjectType: GeodeObjectType): Promise<void> {
    const defaultStyle = getDefaultStyle(geodeObjectType);
    await dataStyleTable.put(
      structuredClone({
        ...(isRecord(defaultStyle) ? defaultStyle : {}),
        data_id: dataId,
        viewer_id: viewerId,
      }),
    );
  }

  // A data the viewer does not show only keeps its visibility in its style
  async function setVisibility(dataId: DataId, visibility: Visibility): Promise<unknown> {
    const result = await forViewerType<unknown>(dataId, {
      image: async (id) => {
        const image_result = await imageStyleStore.setImageVisibility(id, visibility);
        return image_result;
      },
      mesh: async (id) => {
        const mesh_result = await meshStyleStore.setMeshVisibility(id, visibility);
        return mesh_result;
      },
      model: async (id) => {
        const model_result = await modelStyleStore.setModelVisibility(id, visibility);
        return model_result;
      },
      notViewable: async (id) => {
        const style_result = await dataStyleState.mutateStyle(id, { visibility });
        return style_result;
      },
    });
    return result;
  }

  async function applyDefaultStyle(dataId: DataId): Promise<unknown[]> {
    const result = await forViewerType(dataId, {
      image: imageStyleStore.applyImageStyle,
      mesh: meshStyleStore.applyMeshStyle,
      model: modelStyleStore.applyModelStyle,
      notViewable: () => {
        throw new Error(`applyDefaultStyle called for non-viewable item: ${dataId}`);
      },
    });
    return result;
  }

  function exportStores(): DataStyleSnapshot {
    return {
      styles: rowsWithoutViewerId(dataStyleState.styles.value),
      componentStyles: rowsWithoutViewerId(dataStyleState.componentStyles.value),
      modelComponentTypeStyles: rowsWithoutViewerId(dataStyleState.modelComponentTypeStyles.value),
      sceneStyle: withoutViewerId(dataStyleState.sceneStyle.value),
    };
  }

  // oxlint-disable-next-line prefer-readonly-parameter-types -- ObjectStyle (external type) has a mutable index signature and mutable nested StyleValues fields that can't be marked readonly from here.
  async function importStores(snapshot: DataStyleSnapshot): Promise<void> {
    // The snapshot of another viewer holds its reactive styles, which IndexedDB cannot clone
    const stylesSnapshot = toRaw(snapshot.styles);
    const componentStylesSnapshot = toRaw(snapshot.componentStyles);
    const modelComponentTypeStylesSnapshot = toRaw(snapshot.modelComponentTypeStyles ?? {});

    const styles = Object.entries(stylesSnapshot).map(
      // oxlint-disable-next-line prefer-readonly-parameter-types -- same external ObjectStyle limitation as above.
      ([dataId, style]: readonly [DataId, LegacyDataId<ObjectStyle> | ObjectStyle]) =>
        structuredClone({
          ...fromLegacyDataId<ObjectStyle>(style),
          data_id: dataId,
          viewer_id: viewerId,
        }),
    );
    // The rows are written under this viewer, whichever viewer the snapshot comes from
    const componentStyles = Object.values(componentStylesSnapshot).map((style) =>
      structuredClone({ ...style, viewer_id: viewerId }),
    );
    const modelComponentTypeStyles = Object.values(modelComponentTypeStylesSnapshot).map((style) =>
      structuredClone({ ...style, viewer_id: viewerId }),
    );

    // The snapshot replaces the stored styles as a whole: a failed import leaves the previous ones
    await writeTransaction(
      [dataStyleTable, componentDataStyleTable, componentTypeDataStyleTable, sceneStyleDb()],
      async () => {
        await dataStyleState.clear();
        await dataStyleTable.bulkPut(styles);
        await componentDataStyleTable.bulkPut(componentStyles);
        await componentTypeDataStyleTable.bulkPut(modelComponentTypeStyles);
      },
    );
    await dataStyleState.loadFromDatabase();
    await sceneStyleStore.importSceneStyle(snapshot.sceneStyle);
  }

  async function applyAllStylesFromState(): Promise<void> {
    const ids = Object.keys(dataStyleState.styles.value);
    // Restores what can be shown: a non viewable data or an unknown type is skipped
    const promises = ids.map(async (dataId) => {
      await forViewerType<unknown>(dataId, {
        image: imageStyleStore.applyImageStyle,
        mesh: meshStyleStore.applyMeshStyle,
        model: modelStyleStore.applyModelStyle,
        notViewable: () => undefined,
        unknownType: () => undefined,
      });
    });
    await Promise.all(promises);
    await sceneStyleStore.applySceneStyle();
  }

  return {
    addDataStyle,
    applyDefaultStyle,
    setVisibility,
    exportStores,
    importStores,
    applyAllStylesFromState,
    ...dataStyleState,
    ...attributeTimeStepStyle,
    ...imageStyleStore,
    ...meshStyleStore,
    ...modelStyleStore,
    ...sceneStyleStore,
  };
}

type DataStyleStoreDefinition = ReturnType<typeof defineStore<string, DataStyleStoreSetup>>;

// A viewer keeps the store definition it was given first
const dataStyleStoreDefinitions = new Map<ViewerId, DataStyleStoreDefinition>();

// Each viewer has its own store: the same data can be styled differently in two viewers
function useDataStyleStore(viewerId: ViewerId): ReturnType<DataStyleStoreDefinition> {
  let definition = dataStyleStoreDefinitions.get(viewerId);
  if (!definition) {
    definition = defineStore(`dataStyle-${viewerId}`, () => setupDataStyleStore(viewerId));
    dataStyleStoreDefinitions.set(viewerId, definition);
  }
  return definition();
}

export { useDataStyleStore };
export type { DataStyleSnapshot };
