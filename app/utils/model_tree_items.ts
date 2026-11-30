import { type FilterableItem, sortAndFormatItems } from "@ogw_front/composables/tree_filter";
import type { ModelTreeCache, useModelTree } from "@ogw_front/composables/model_tree";
import type { SearchQuery, SortType } from "@ogw_front/types/ui";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ModelTreeItem } from "@ogw_front/types/props/viewer/object_tree";
import type { ViewerId } from "@geode/opengeodeweb-viewer/schema_types";

type WithRelations = ReturnType<typeof useModelTree>["withRelations"];

// What the model tree view shows: the filtered categories, or the groups matching the search
interface ModelTreeItemsSource {
  search: SearchQuery;
  categories: readonly FilterableItem[];
  cache: ModelTreeCache | undefined;
  sortType: SortType;
  withRelations: WithRelations;
}

// The sort keeps the items it is given, but returns them typed as filterable items
function sortTreeItems(
  items: readonly FilterableItem[] | undefined,
  sortType: SortType,
): ModelTreeItem[] {
  // oxlint-disable-next-line no-unsafe-type-assertion -- the items sorted are model tree items
  return sortAndFormatItems(items, sortType) as ModelTreeItem[];
}

function matchesSearch(item: ModelTreeItem, query: SearchQuery): boolean {
  return (
    (item.title ?? "").toLowerCase().includes(query) ||
    item.id.toLowerCase().includes(query) ||
    (item.children ?? []).some((child) => matchesSearch(child, query))
  );
}

function searchGroups(
  cache: ModelTreeCache | undefined,
  query: SearchQuery,
  sortType: SortType,
): ModelTreeItem[] {
  // oxlint-disable-next-line no-unsafe-type-assertion -- the cached components are model tree items
  const groups = (cache ?? {}) as Record<ModelComponentType, ModelTreeItem[]>;
  const result: ModelTreeItem[] = [];
  for (const [type, components] of Object.entries(groups)) {
    const matches = components.filter((component) => matchesSearch(component, query));
    if (matches.length > 0) {
      result.push({
        id: type,
        title: `${type}s (${matches.length})`,
        children: sortTreeItems(matches, sortType),
      });
    }
  }
  return result;
}

function modelTreeItems({
  search,
  categories,
  cache,
  sortType,
  withRelations,
}: ModelTreeItemsSource): ModelTreeItem[] {
  if (search) {
    const query = search.toLowerCase();
    return sortTreeItems(searchGroups(cache, query, sortType), sortType);
  }
  const result: ModelTreeItem[] = [];
  for (const category of categories) {
    // oxlint-disable-next-line no-unsafe-type-assertion -- a category is keyed by its component type
    const categoryId = category.id as ModelComponentType;
    result.push({
      ...category,
      id: categoryId,
      children: withRelations(categoryId, sortTreeItems(cache?.[categoryId], sortType), sortType),
    });
  }
  return result;
}

function extractComponentIds(node: ModelTreeItem): ModelComponentId[] {
  if (node.children) {
    return node.children.flatMap((child) => extractComponentIds(child));
  }
  return [node.id];
}

function extractViewerIds(node: ModelTreeItem): ViewerId[] {
  if (node.children) {
    return node.children.flatMap((child) => extractViewerIds(child));
  }
  if (node.viewer_id !== undefined && Number.isInteger(node.viewer_id)) {
    return [node.viewer_id];
  }
  return [];
}

function getLeafViewerIds(item: ModelTreeItem): ViewerId[] {
  return extractViewerIds(item.raw ?? item);
}

export { extractComponentIds, extractViewerIds, getLeafViewerIds, modelTreeItems };
