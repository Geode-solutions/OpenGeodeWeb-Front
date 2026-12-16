import type {
  GeodeIdentified,
  GeodeObjectTyped,
  ModelId,
  TreeNodeId,
  ViewerObjectTyped,
} from "@ogw_front/types/identifiers";
import type { TreeGroup, TreeNode } from "@ogw_front/types/tree";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";
import type { Pixels } from "@ogw_front/types/ui";
import type { Ref } from "vue";

interface TreeviewChild extends TreeNode, GeodeIdentified, GeodeObjectTyped, ViewerObjectTyped {
  id: DataId;
  // Still being loaded in the viewer: shown with a spinner and not interactive yet
  loading?: boolean;
}

// A file being imported: shown in its type group while the back-end converts it, before its data exist
interface PendingImport extends TreeNode, GeodeObjectTyped {
  loading: true;
}

type TreeviewGroup = TreeGroup<TreeviewChild>;

interface TreeviewSnapshot {
  opened_views?: OpenedView[];
  panelWidth?: Pixels;
  additionalPanelWidth?: Pixels;
  rowHeights?: Pixels[];
  selectionIds?: DataId[];
  selection?: (DataId | { id: DataId })[];
}

type ReadonlyOpenedView = Omit<OpenedView, "opened"> & {
  readonly opened: readonly TreeNodeId[];
};

interface ReadonlyTreeviewSnapshot {
  opened_views?: readonly ReadonlyOpenedView[];
  panelWidth?: Pixels;
  additionalPanelWidth?: Pixels;
  rowHeights?: readonly Pixels[];
  selectionIds?: readonly DataId[];
  selection?: readonly (DataId | { id: DataId })[];
}

// The state of the treeview store, shared by its parts
interface TreeviewState {
  items: Ref<TreeviewGroup[]>;
  selection: Ref<DataId[]>;
  activeItems: Ref<TreeNodeId[]>;
  opened_views: Ref<OpenedView[]>;
  panelWidth: Ref<Pixels>;
  additionalPanelWidth: Ref<Pixels>;
  isImporting: Ref<boolean>;
  pendingImports: Ref<PendingImport[]>;
  // The data of the last import the user has not seen yet
  newDataIds: Ref<DataId[]>;
  // The groups the last import unfolded, and the row the tree scrolls to
  revealedGroups: Ref<GeodeObjectType[]>;
  rowToReveal: Ref<TreeNodeId | undefined>;
  // The selection of a project being loaded, applied once its data are in the tree
  pendingSelectionIds: Ref<DataId[]>;
  rowHeights: Ref<Pixels[]>;
  // Model hovered in the objects tree or on its model tree header: not saved
  hoveredModelId: Ref<ModelId | undefined>;
}

export type {
  PendingImport,
  ReadonlyOpenedView,
  ReadonlyTreeviewSnapshot,
  TreeviewChild,
  TreeviewGroup,
  TreeviewSnapshot,
  TreeviewState,
};
