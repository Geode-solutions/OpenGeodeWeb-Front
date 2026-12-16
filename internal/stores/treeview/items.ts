import type { DataId, GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type {
  GeodeObjectType,
  ViewerObjectType,
} from "@geode/opengeodeweb-microservice/data_types";
import type { TreeviewChild, TreeviewState } from "./types";
import type { DataName } from "@ogw_front/types/data";
import type { TreeNode } from "@ogw_front/types/tree";
import { clearHoveredModel } from "./views_shared";
import { dropNewData } from "./last_import";

// Numbers in their numeric order, case ignored
const TITLE_ORDER: Intl.CollatorOptions = { numeric: true, sensitivity: "base" };

function sortByTitle(nodes: Pick<TreeNode, "title">[]): void {
  nodes.sort((nodeA, nodeB) => nodeA.title.localeCompare(nodeB.title, undefined, TITLE_ORDER));
}

// A data is listed in the group of its type, created when it is the first one
function addToGroup(
  state: TreeviewState,
  geodeObjectType: GeodeObjectType,
  child: TreeviewChild,
): void {
  const group = state.items.value.find((item) => item.title === geodeObjectType);
  if (group) {
    group.children.push(child);
    sortByTitle(group.children);
    return;
  }
  state.items.value.push({ id: geodeObjectType, title: geodeObjectType, children: [child] });
  sortByTitle(state.items.value);
}

function useTreeviewItems(state: TreeviewState): {
  addItem: (
    geodeObjectType: GeodeObjectType,
    name: DataName,
    dataId: DataId,
    geode_id: GeodeId,
    viewer_object_type: ViewerObjectType,
  ) => void;
  removeItem: (dataId: DataId) => void;
} {
  function addItem(
    geodeObjectType: GeodeObjectType,
    name: DataName,
    dataId: DataId,
    geode_id: GeodeId,
    viewer_object_type: ViewerObjectType,
  ): void {
    // Loading until the import workflow has it in the viewer (see untilLoaded)
    addToGroup(state, geodeObjectType, {
      title: name,
      id: dataId,
      geode_id,
      viewer_object_type,
      geode_object_type: geodeObjectType,
      loading: true,
    });
    state.selection.value = [...state.selection.value, dataId];
  }

  // A group left empty is removed with its last data
  function removeItem(dataId: DataId): void {
    clearHoveredModel(state, dataId);
    dropNewData(state, dataId);
    const groupIndex = state.items.value.findIndex((group) =>
      group.children.some((child) => child.id === dataId),
    );
    const group = state.items.value[groupIndex];
    if (!group) {
      return;
    }
    group.children.splice(
      group.children.findIndex((child) => child.id === dataId),
      1,
    );
    if (group.children.length === 0) {
      state.items.value.splice(groupIndex, 1);
    }
    state.selection.value = state.selection.value.filter((selectionId) => selectionId !== dataId);
  }

  return { addItem, removeItem };
}

export { sortByTitle, useTreeviewItems };
