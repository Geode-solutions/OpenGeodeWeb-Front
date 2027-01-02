import type {
  GlobalObjectsTreeItem,
  LinkedTreeRow,
  TreeRowHoverPayload,
} from "@ogw_front/types/props/viewer/object_tree";
import { isImage, isModel } from "@ogw_front/utils/viewer_object_type";
import type { ComputedRef } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useHoverhighlight } from "@ogw_front/composables/hover_highlight";
import { useNewDataSeen } from "@ogw_front/composables/new_data_seen";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

interface TreeRowHover extends ReturnType<typeof useNewDataSeen> {
  // The row of the model whose tree header is hovered
  linkedRow: ComputedRef<LinkedTreeRow | undefined>;
  handleHoverEnter: (payload: TreeRowHoverPayload<GlobalObjectsTreeItem>) => void;
  handleHoverLeave: (payload: TreeRowHoverPayload<GlobalObjectsTreeItem>) => void;
}

// Hovering a row of the objects tree highlights its data in the viewer, and the tree of a model. A new data is then seen
function useTreeRowHover(viewerId: ViewerId): TreeRowHover {
  const treeviewStore = useTreeviewStore(viewerId);
  const dataStore = useDataStore();
  const { onHoverEnter, onHoverLeave } = useHoverhighlight(viewerId);

  const linkedRow = computed<LinkedTreeRow | undefined>(() => {
    const id = treeviewStore.hoveredModelId;
    if (id === undefined) {
      return undefined;
    }
    const color = treeviewStore.viewColor(id);
    if (color === undefined) {
      return undefined;
    }
    return { id, color };
  });

  function handleHoverEnter({
    item,
    immediate = false,
  }: TreeRowHoverPayload<GlobalObjectsTreeItem>): void {
    const actualItem = item.raw ?? item;

    // Images are not pickable: the viewer has nothing to highlight
    if (!actualItem.viewer_object_type || isImage(actualItem)) {
      return;
    }

    const itemIsModel = isModel(actualItem);
    if (itemIsModel) {
      treeviewStore.setHoveredModel(actualItem.id);
    }

    onHoverEnter(
      actualItem.id,
      async () => {
        if (!itemIsModel) {
          return [];
        }
        const blockIds = await dataStore.getAllModelComponentsBlockIds(actualItem.id);
        return blockIds;
      },
      itemIsModel ? "model" : "mesh",
      immediate,
    );
  }

  function handleHoverLeave({ item }: TreeRowHoverPayload<GlobalObjectsTreeItem>): void {
    const actualItem = item.raw ?? item;
    if (!actualItem.viewer_object_type || isImage(actualItem)) {
      return;
    }
    if (treeviewStore.hoveredModelId === actualItem.id) {
      treeviewStore.setHoveredModel(undefined);
    }
    onHoverLeave(actualItem.id);
  }

  return { linkedRow, handleHoverEnter, handleHoverLeave, ...useNewDataSeen() };
}

export { useTreeRowHover };
