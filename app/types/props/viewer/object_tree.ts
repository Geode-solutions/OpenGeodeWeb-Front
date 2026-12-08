import type { CssColor, Title } from "@ogw_front/types/ui";
import type { BlockId } from "@geode/opengeodeweb-viewer/schema_types";
import type { ComponentRelations } from "@ogw_internal/stores/data/model/relations";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { PhysicalValue } from "@ogw_front/types/attribute";
import type { TreeNodeId } from "@ogw_front/types/identifiers";

// A row tinted from outside the tree, e.g. while its model tree header is hovered
interface LinkedTreeRow {
  id: TreeNodeId;
  color: CssColor;
}

// What a tree row sends when the pointer enters or leaves it
interface TreeRowHoverPayload<Item = DisplayItem> {
  item: Item;
  immediate?: boolean;
}

// A row of a model tree: a component, a type of components or a group of related components
interface ModelTreeItem {
  raw?: ModelTreeItem;
  id: TreeNodeId;
  category?: ModelComponentType;
  children?: ModelTreeItem[];
  relation?: keyof ComponentRelations;
  block_id?: BlockId;
  title?: Title;
}

// A property, or a component carrying it with its value
interface PhysicalPropertyRow {
  raw?: PhysicalPropertyRow;
  id: TreeNodeId;
  title?: Title;
  children?: PhysicalPropertyRow[];
  block_id?: BlockId;
  // Of all the components carrying a property
  block_ids?: BlockId[];
  physical_value?: PhysicalValue;
}

export type { LinkedTreeRow, ModelTreeItem, PhysicalPropertyRow, TreeRowHoverPayload };
