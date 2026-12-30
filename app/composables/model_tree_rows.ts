import {
  MODEL_TREE_SECTION_IDS,
  isSectionId,
  modelTreeSections,
} from "@ogw_front/utils/model_tree_sections";
import type { ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { ModelTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import type { PhysicalPropertyNode } from "@ogw_front/utils/physical_properties_tree";
import type { TreeFilterCategory } from "@ogw_front/types/tree";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { modelTreeItems } from "@ogw_front/utils/model_tree_items";
import { useModelPhysicalProperties } from "@ogw_front/composables/model_physical_properties";
import { useModelTree } from "@ogw_front/composables/model_tree";
import { useTreeFilter } from "@ogw_front/composables/tree_filter";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The ids of the rows that can be opened, with those under them
function openableIds(items: readonly ModelTreeItem[]): TreeNodeId[] {
  return items.flatMap((item) => {
    if (item.children === undefined || item.children.length === 0) {
      return [];
    }
    return [item.id, ...openableIds(item.children)];
  });
}

// The opened rows of a model tree, saved with its view. Its sections are open unless the user folds them
function useOpenedRows(
  viewerId: ViewerId,
  modelId: ModelId,
  items: Readonly<Ref<ModelTreeItem[]>>,
): {
  opened: Ref<TreeNodeId[]>;
  isCollapsed: ComputedRef<boolean>;
  collapseAll: () => void;
  expandAll: () => void;
} {
  const treeviewStore = useTreeviewStore(viewerId);
  const view = computed(() => treeviewStore.opened_views.find(({ id }) => id === modelId));
  const openedRows = computed(() => view.value?.opened ?? []);
  const openedSections = computed(() =>
    Object.values(MODEL_TREE_SECTION_IDS).filter(
      (sectionId) => view.value?.folded_sections?.includes(sectionId) !== true,
    ),
  );

  const opened = computed<TreeNodeId[]>({
    get: () => [...openedSections.value, ...openedRows.value],
    set: (rowIds) => {
      treeviewStore.setOpened(
        modelId,
        rowIds.filter((rowId) => !isSectionId(rowId)),
      );
      treeviewStore.setFoldedSections(
        modelId,
        Object.values(MODEL_TREE_SECTION_IDS).filter((sectionId) => !rowIds.includes(sectionId)),
      );
    },
  });

  // The sections keep showing their first rows
  function collapseAll(): void {
    treeviewStore.setOpened(modelId, []);
  }

  function expandAll(): void {
    opened.value = [...Object.values(MODEL_TREE_SECTION_IDS), ...openableIds(items.value)];
  }

  return {
    opened,
    isCollapsed: computed(() => openedRows.value.length === 0),
    collapseAll,
    expandAll,
  };
}

// The rows of the tree of a model: its components, and its physical properties when it has some. The search, the sort and
// The filter are on both
export function useModelTreeRows(
  viewerId: ViewerId,
  modelId: ModelId,
): Pick<
  ReturnType<typeof useTreeFilter>,
  "search" | "sortType" | "filterOptions" | "toggleSort" | "customFilter"
> &
  Pick<
    ReturnType<typeof useModelTree>,
    "isLoading" | "collectionTypes" | "selection" | "updateVisibility"
  > &
  ReturnType<typeof useOpenedRows> & {
    availableFilterOptions: ComputedRef<TreeFilterCategory[]>;
    components: ComputedRef<ModelTreeItem[]>;
    items: ComputedRef<ModelTreeItem[]>;
    // By the id of their row, also those a search hides: the coloring takes all their components
    propertiesById: ComputedRef<Map<TreeNodeId, PhysicalPropertyNode>>;
  } {
  const {
    isLoading,
    localCategories,
    cache,
    collectionTypes,
    withRelations,
    selection,
    updateVisibility,
  } = useModelTree(viewerId, modelId);
  const filter = useTreeFilter(localCategories);
  const { search, sortType, filterOptions, toggleSort, customFilter } = filter;
  const { physicalProperties, rows, propertyFilterOptions } = useModelPhysicalProperties(modelId, {
    search,
    sortType,
    filterOptions,
  });

  const components = computed(() =>
    modelTreeItems({
      search: search.value,
      categories: filter.processedItems.value,
      cache: cache.value,
      sortType: sortType.value,
      withRelations,
    }),
  );
  const items = computed(() => {
    if (physicalProperties.value.length === 0) {
      return components.value;
    }
    return modelTreeSections(components.value, rows.value);
  });

  return {
    isLoading,
    collectionTypes,
    selection,
    updateVisibility,
    search,
    sortType,
    filterOptions,
    toggleSort,
    customFilter,
    availableFilterOptions: computed(() => [
      ...filter.availableFilterOptions.value,
      ...propertyFilterOptions.value,
    ]),
    components,
    items,
    propertiesById: computed(
      () => new Map(physicalProperties.value.map((node) => [node.id, node])),
    ),
    ...useOpenedRows(viewerId, modelId, items),
  };
}
