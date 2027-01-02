import type { CssColor, Title, Tooltip } from "@ogw_front/types/ui";
import type { GeodeObjectTyped, TreeNodeId, ViewerObjectTyped } from "@ogw_front/types/identifiers";
import type { BlockId } from "@geode/opengeodeweb-viewer/schema_types";
import type { ComponentRelations } from "@ogw_internal/stores/data/model/relations";
import type { DisplayItem } from "@ogw_front/composables/virtual_tree";
import type { ModelComponentType } from "@ogw_front/types/model";
import type { ModelTreeSection } from "@ogw_front/utils/model_tree_sections";
import type { PhysicalProperty } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { PhysicalValue } from "@ogw_front/types/attribute";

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

// A row of the objects tree: a data, a group of data by type, a basemap or another online data
interface GlobalObjectsTreeItem extends Partial<GeodeObjectTyped>, Partial<ViewerObjectTyped> {
  raw?: GlobalObjectsTreeItem;
  id: TreeNodeId;
  title?: Title;
  children?: GlobalObjectsTreeItem[];
  // Not interactive yet: a spinner stands for its eye
  loading?: boolean;
  // Its eye is greyed, and says why
  disabledEyeHint?: Tooltip;
  // A spinner beside its title, which leaves the row usable
  downloading?: boolean;
  // A small sign beside its title, and what it says
  warning?: Tooltip | undefined;
}

// A row of a model tree: a component, a type of components, a group of related components, a physical property, or the
// Title of a section
interface ModelTreeItem {
  raw?: ModelTreeItem;
  id: TreeNodeId;
  category?: ModelComponentType;
  children?: ModelTreeItem[];
  relation?: keyof ComponentRelations;
  block_id?: BlockId;
  title?: Title;
  section?: ModelTreeSection;
  physical_property?: PhysicalProperty["name"];
  // Of a component listed under a physical property
  physical_value?: PhysicalValue;
}

export type { GlobalObjectsTreeItem, LinkedTreeRow, ModelTreeItem, TreeRowHoverPayload };
