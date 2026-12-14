// Local imports
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// Opens the a, b and c model trees, in this order
function openTrees(): ReturnType<typeof useTreeviewStore> {
  const treeviewStore = useTreeviewStore("viewer_1");
  treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
  treeviewStore.displayAdditionalTree("b", "cube", "BRep");
  treeviewStore.displayAdditionalTree("c", "test", "BRep");
  return treeviewStore;
}

export { openTrees };
