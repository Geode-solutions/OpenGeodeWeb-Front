import type { CssColor, Pixels, Title } from "@ogw_front/types/ui";
import type {
  GeodeObjectTyped,
  ModelId,
  TreeNodeId,
  TreeViewId,
} from "@ogw_front/types/identifiers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { TableDefinition } from "./table_definition";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface OpenedView extends Partial<GeodeObjectTyped> {
  // The objects tree, the model tree (mesh components) of a model, or its physical properties
  type: "object" | "component" | "physical_properties";
  id: TreeViewId;
  // The model of a physical properties tree: a model tree has the id of its model
  model_id?: ModelId;
  title: Title;
  scrollTop: Pixels;
  opened: TreeNodeId[];
  // Ties a model tree to its row in the objects tree
  color?: CssColor;
  // A model tree reduced to its button in the activity bar: still open, with its state kept
  collapsed?: boolean;
}

interface TreeviewConfigRecord {
  viewer_id: ViewerId;
  opened_views: OpenedView[];
  panelWidth: Pixels;
  additionalPanelWidth: Pixels;
  selectionIds: DataId[];
  rowHeights: Pixels[];
}

const treeviewConfigTable: TableDefinition = {
  name: "treeview_config",
  schema: "viewer_id",
};

export { treeviewConfigTable };
export type { OpenedView, TreeviewConfigRecord };
