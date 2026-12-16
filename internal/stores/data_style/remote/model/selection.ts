import type { ModelId, ModelIdentified, TreeNodeId } from "@ogw_front/types/identifiers";
import { MESH_COMPONENT_TYPES } from "@ogw_front/utils/default_styles";
import type { ModelComponentRecord } from "@ogw_internal/stores/data/model/mesh_components";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { StyleValues } from "@ogw_internal/stores/data_style/remote/types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { modelComponentsOf } from "@ogw_internal/database/queries";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import type { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

type DataStyleState = ReturnType<typeof useRemoteDataStyleState>;

function groupComponentsByType(
  components: readonly ModelComponentRecord[],
): Record<ModelComponentType, ModelComponentRecord[]> {
  const componentsByType: Record<ModelComponentType, ModelComponentRecord[]> = Object.fromEntries(
    MESH_COMPONENT_TYPES.map((componentType) => [componentType, []]),
  );
  for (const component of components) {
    const list = componentsByType[component.type];
    if (list !== undefined) {
      list.push(component);
    }
  }
  return componentsByType;
}

interface TypeSelectionContext extends Readonly<ModelIdentified> {
  readonly groupStyles: ReturnType<DataStyleState["getStyle"]>;
  readonly dataStyleState: DataStyleState;
}

function computeTypeSelection(
  componentType: ModelComponentType,
  typeComponents: readonly ModelComponentRecord[],
  context: TypeSelectionContext,
): TreeNodeId[] {
  const { modelId, groupStyles, dataStyleState } = context;
  const typeKey = `${componentType.toLowerCase()}s`;
  const typeStyleKey = `${modelId}_${componentType}`;
  const typeStyle = dataStyleState.modelComponentTypeStyles.value[typeStyleKey];
  // oxlint-disable-next-line no-unsafe-type-assertion -- dynamically-keyed lookup into StyleValues; see other database/style casts in this codebase.
  const groupTypeStyle = (groupStyles as unknown as Record<string, StyleValues | undefined>)[
    typeKey
  ];
  const defaultVisibility =
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility field is defined by the data style schema.
    (typeStyle?.visibility as boolean | undefined) ??
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility field is defined by the data style schema.
    (groupTypeStyle?.visibility as boolean | undefined) ??
    true;

  const selection: TreeNodeId[] = [];
  let allVisible = true;
  for (const component of typeComponents) {
    const styleKey = `${modelId}_${component.geode_id}`;
    const componentStyle = dataStyleState.componentStyles.value[styleKey];
    // oxlint-disable-next-line no-unsafe-type-assertion -- visibility field is defined by the data style schema.
    const isVisible = (componentStyle?.visibility as boolean | undefined) ?? defaultVisibility;
    if (isVisible) {
      selection.push(component.geode_id);
    } else {
      allVisible = false;
    }
  }
  if (allVisible) {
    selection.push(componentType);
  }
  return selection;
}

function buildSelection(
  modelId: ModelId,
  components: readonly ModelComponentRecord[],
  dataStyleState: DataStyleState,
): TreeNodeId[] {
  const componentsByType = groupComponentsByType(components);
  const groupStyles = dataStyleState.getStyle(modelId);
  const context: TypeSelectionContext = { modelId, groupStyles, dataStyleState };

  const selection: TreeNodeId[] = [];
  for (const componentType of MESH_COMPONENT_TYPES) {
    const typeComponents = componentsByType[componentType] ?? [];
    if (typeComponents.length === 0) {
      continue;
    }
    selection.push(...computeTypeSelection(componentType, typeComponents, context));
  }
  return selection;
}

const componentsCache = new Map<ModelId, Ref<ModelComponentRecord[]>>();

// The mesh components of a model, loaded once from the database and shared by its computeds
function useRemoteModelComponentRecords(modelId: ModelId): Ref<ModelComponentRecord[]> {
  const cachedComponents = componentsCache.get(modelId);
  if (cachedComponents !== undefined) {
    return cachedComponents;
  }

  const allComponents = ref<ModelComponentRecord[]>([]);

  void (async (): Promise<void> => {
    try {
      allComponents.value = await modelComponentsOf(modelId).toArray();
    } catch {
      allComponents.value = [];
    }
  })();

  componentsCache.set(modelId, allComponents);
  return allComponents;
}

function useRemoteModelSelection(
  viewerId: ViewerId,
  modelId: ModelId | undefined,
  dataStyleState: DataStyleState,
): ComputedRef<TreeNodeId[]> {
  if (modelId === undefined || modelId === "") {
    return computed<TreeNodeId[]>(() => []);
  }

  // Each viewer caches the selections of its own styles
  const selectionCache = runInViewerScope(
    viewerId,
    "modelSelection",
    () => new Map<ModelId, ComputedRef<TreeNodeId[]>>(),
  );
  const cacheKey = modelId;
  const cachedSelection = selectionCache.get(cacheKey);
  if (cachedSelection !== undefined) {
    return cachedSelection;
  }

  const allComponents = useRemoteModelComponentRecords(modelId);

  const computedSelection = computed(() => {
    if (allComponents.value.length === 0) {
      return [];
    }
    return buildSelection(modelId, allComponents.value, dataStyleState);
  });

  selectionCache.set(cacheKey, computedSelection);
  return computedSelection;
}

const componentTypesCache = new Map<ModelId, ComputedRef<ModelComponentType[]>>();

// The mesh component types the model has at least one component of
function useRemoteModelComponentTypes(
  modelId: ModelId | undefined,
): ComputedRef<ModelComponentType[]> {
  if (modelId === undefined || modelId === "") {
    return computed<ModelComponentType[]>(() => []);
  }

  const cachedTypes = componentTypesCache.get(modelId);
  if (cachedTypes !== undefined) {
    return cachedTypes;
  }

  const allComponents = useRemoteModelComponentRecords(modelId);
  const computedTypes = computed(() => {
    const componentsByType = groupComponentsByType(allComponents.value);
    return MESH_COMPONENT_TYPES.filter(
      (componentType) => (componentsByType[componentType] ?? []).length > 0,
    );
  });

  componentTypesCache.set(modelId, computedTypes);
  return computedTypes;
}

export { buildSelection, useRemoteModelComponentTypes, useRemoteModelSelection };
