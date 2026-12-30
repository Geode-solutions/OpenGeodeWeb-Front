import {
  type PhysicalPropertyNode,
  physicalPropertyNodes,
  physicalPropertyTitle,
  searchPhysicalProperties,
  sortPhysicalPropertyLeaves,
} from "@ogw_front/utils/physical_properties_tree";
import type { SearchQuery, SortType } from "@ogw_front/types/ui";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { TreeFilterCategory } from "@ogw_front/types/tree";
import { useDataStore } from "@ogw_front/stores/data";

// What a tree is searched, sorted and filtered with
interface TreeControls {
  search: Readonly<Ref<SearchQuery>>;
  sortType: Readonly<Ref<SortType>>;
  filterOptions: Ref<Record<TreeFilterCategory, boolean>>;
}

// The physical properties of a model, from the database (stored at the model import): all of them, and the rows its tree
// Shows once filtered by property, sorted and searched
export function useModelPhysicalProperties(
  modelId: ModelId,
  { search, sortType, filterOptions }: TreeControls,
): {
  physicalProperties: ComputedRef<PhysicalPropertyNode[]>;
  rows: ComputedRef<PhysicalPropertyNode[]>;
  propertyFilterOptions: ComputedRef<TreeFilterCategory[]>;
} {
  const dataStore = useDataStore();
  const storedPhysicalProperties = dataStore.refPhysicalProperties(modelId);
  const meshGroups = dataStore.refFormatedMeshComponents(modelId);

  const physicalProperties = computed(() => {
    if (!storedPhysicalProperties.value || !meshGroups.value) {
      return [];
    }
    const components = meshGroups.value.flatMap((group) => group.children);
    return physicalPropertyNodes(storedPhysicalProperties.value, components);
  });

  // One filter per property, by its name
  const propertyFilterOptions = computed(() =>
    physicalProperties.value.map((node) => physicalPropertyTitle(node.physical_property)),
  );
  watch(
    propertyFilterOptions,
    (options) => {
      for (const option of options) {
        filterOptions.value[option] ??= true;
      }
    },
    { immediate: true },
  );

  // The components of each property, by name or by id
  const rows = computed(() => {
    const shown: PhysicalPropertyNode[] = [];
    for (const node of physicalProperties.value) {
      if (filterOptions.value[physicalPropertyTitle(node.physical_property)] !== false) {
        shown.push({
          ...node,
          children: sortPhysicalPropertyLeaves(node.children, sortType.value),
        });
      }
    }
    if (!search.value) {
      return shown;
    }
    return searchPhysicalProperties(shown, search.value.toLowerCase());
  });

  return { physicalProperties, rows, propertyFilterOptions };
}
