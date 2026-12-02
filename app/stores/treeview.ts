import type { CssColor, Pixels, Title } from "@ogw_front/types/ui";
import type { DataId, GeodeId } from "@geode/opengeodeweb-microservice/schema_types";
import type {
  GeodeIdentified,
  GeodeObjectTyped,
  ModelId,
  TreeNodeId,
  TreeViewId,
  ViewerObjectTyped,
} from "@ogw_front/types/identifiers";
import type {
  GeodeObjectType,
  ViewerObjectType,
} from "@geode/opengeodeweb-microservice/data_types";
import type {
  OpenedView,
  TreeviewConfigRecord,
} from "@ogw_internal/database/tables/treeview_config";
import { type Ref, ref, watch } from "vue";
import type { TreeGroup, TreeNode, TreeViewIndex } from "@ogw_front/types/tree";
import {
  nextModelTreeColor,
  physicalPropertiesViewId,
  viewModelId,
} from "@ogw_front/utils/treeview";
import type { DataName } from "@ogw_front/types/data";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { consola } from "consola";

// Not auto-fixable (eslint's sort-imports core rule has no autofixer) and this file's import order doesn't match its syntax-kind-then-alphabetical requirement - left as-is rather than manually reordered across the codebase for a purely cosmetic rule.
// oxlint-disable eslint/sort-imports, eslint/max-lines
import { defineStore } from "pinia";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";

const PANEL_WIDTH = 300;

interface TreeviewChild extends TreeNode, GeodeIdentified, GeodeObjectTyped, ViewerObjectTyped {
  id: DataId;
  // Still being loaded in the viewer: shown with a spinner and not interactive yet
  loading?: boolean;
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

function defaultOpenedViews(): OpenedView[] {
  return [{ type: "object", id: "main", title: "Objects", scrollTop: 0, opened: [] }];
}

type ReadonlyOpenedView = Omit<OpenedView, "opened"> & {
  readonly opened: readonly TreeNodeId[];
};
type ReadonlyTreeviewGroup = Omit<TreeviewGroup, "children"> & {
  readonly children: readonly TreeviewChild[];
};
interface ReadonlyTreeviewSnapshot {
  opened_views?: readonly ReadonlyOpenedView[];
  panelWidth?: Pixels;
  additionalPanelWidth?: Pixels;
  rowHeights?: readonly Pixels[];
  selectionIds?: readonly DataId[];
  selection?: readonly (DataId | { id: DataId })[];
}

// Model trees saved before they had a color get one, distinct from the others
function withModelTreeColors(views: OpenedView[]): OpenedView[] {
  const used: (CssColor | undefined)[] = views.map((view) => view.color);
  for (const view of views) {
    if (view.type !== "object" && view.color === undefined) {
      view.color = nextModelTreeColor(used);
      used.push(view.color);
    }
  }
  return views;
}

function snapshotSelectionIds(snapshot: ReadonlyTreeviewSnapshot | undefined): DataId[] {
  if (snapshot?.selectionIds) {
    return [...snapshot.selectionIds];
  }
  return (snapshot?.selection ?? []).map((selectionItem: DataId | { id: DataId }) =>
    typeof selectionItem === "string" ? selectionItem : selectionItem.id,
  );
}

interface TreeviewStoreSetup {
  items: Ref<TreeviewGroup[]>;
  selection: Ref<string[]>;
  activeItems: Ref<string[]>;
  opened_views: Ref<OpenedView[]>;
  panelWidth: Ref<number>;
  additionalPanelWidth: Ref<number>;
  rowHeights: Ref<number[]>;
  hoveredModelId: Ref<string | undefined>;
  openedModelColor: (modelId: string) => string | undefined;
  viewColor: (viewId: string) => string | undefined;
  setHoveredModel: (id: string | undefined) => void;
  addItem: (
    geodeObjectType: GeodeObjectType,
    name: string,
    dataId: DataId,
    geodeId: GeodeId,
    viewerObjectType: ViewerObjectType,
  ) => void;
  untilLoaded: <Result>(dataId: DataId, importing: Promise<Result>) => Promise<Result>;
  removeItem: (dataId: DataId) => void;
  renameItem: (dataId: DataId, newName: string) => void;
  displayAdditionalTree: (
    id: string,
    title: string | undefined,
    geodeObjectType: GeodeObjectType,
  ) => void;
  displayPhysicalPropertiesTree: (
    modelId: string,
    title: string | undefined,
    geodeObjectType: GeodeObjectType | undefined,
  ) => void;
  closeView: (id: string) => void;
  toggleView: (id: string) => void;
  setCollapsed: (id: string, collapsed: boolean) => void;
  toggleCollapsed: (id: string) => void;
  setAllCollapsed: (collapsed: boolean) => void;
  moveView: (fromIndex: number, toIndex: number) => void;
  importStores: (snapshot: ReadonlyTreeviewSnapshot | undefined) => void;
  displayFileTree: () => void;
  setPanelWidth: (width: number) => void;
  setAdditionalPanelWidth: (width: number) => void;
  setScrollTop: (viewId: string, scrollTop: number) => void;
  setOpened: (viewId: string, opened: readonly string[]) => void;
  setRowHeights: (heights: readonly number[]) => void;
  exportStores: () => Omit<TreeviewConfigRecord, "viewer_id">;
  finalizeImportSelection: () => void;
  clear: () => void;
}

// oxlint-disable-next-line max-lines-per-function, max-statements
function setupTreeviewStore(viewerId: ViewerId): TreeviewStoreSetup {
  const items = ref<TreeviewGroup[]>([]);
  const selection = ref<DataId[]>([]);
  const activeItems = ref<TreeNodeId[]>([]);
  const opened_views = ref<OpenedView[]>(defaultOpenedViews());
  const panelWidth = ref(PANEL_WIDTH);
  const additionalPanelWidth = ref(PANEL_WIDTH);
  const pendingSelectionIds = ref<DataId[]>([]);
  const rowHeights = ref<Pixels[]>([]);
  // Model hovered in the objects tree or on its model tree header: not saved
  const hoveredModelId = ref<ModelId | undefined>(undefined);

  const treeviewConfigTable = treeviewConfigDb();

  async function loadConfig(): Promise<void> {
    try {
      const config = await treeviewConfigTable.get(viewerId);
      if (config?.opened_views) {
        opened_views.value = withModelTreeColors(config.opened_views);
      }
      if (config?.panelWidth !== undefined && config.panelWidth !== 0) {
        panelWidth.value = config.panelWidth;
      }
      if (config?.additionalPanelWidth !== undefined && config.additionalPanelWidth !== 0) {
        additionalPanelWidth.value = config.additionalPanelWidth;
      }
      if (config?.selectionIds) {
        selection.value = config.selectionIds;
      }
      if (config?.rowHeights) {
        rowHeights.value = config.rowHeights;
      }
    } catch (error) {
      consola.error("Failed to load treeview config:", String(error));
    }
  }
  // oxlint-disable-next-line typescript/no-floating-promises -- loadConfig catches its own errors internally.
  loadConfig();

  watch(
    [opened_views, panelWidth, additionalPanelWidth, selection, rowHeights],
    async () => {
      // oxlint-disable-next-line unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape ref; result matches the source type.
      const clean_opened_views = JSON.parse(JSON.stringify(opened_views.value)) as OpenedView[];
      // oxlint-disable-next-line unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape ref; result matches the source type.
      const cleanSelectionIds = JSON.parse(JSON.stringify(selection.value)) as DataId[];
      // oxlint-disable-next-line unicorn/prefer-structured-clone, no-unsafe-type-assertion -- JSON round-trip of a known-shape ref; result matches the source type.
      const clean_rowHeights = JSON.parse(JSON.stringify(rowHeights.value)) as Pixels[];

      // Best-effort persistence: a failure is logged, not thrown.
      try {
        await treeviewConfigTable.put({
          viewer_id: viewerId,
          opened_views: clean_opened_views,
          panelWidth: panelWidth.value,
          additionalPanelWidth: additionalPanelWidth.value,
          selectionIds: cleanSelectionIds,
          rowHeights: clean_rowHeights,
        });
      } catch (error) {
        consola.error("Failed to save treeview config:", String(error));
      }
    },
    { deep: true },
  );

  // No mouseleave is sent for an element removed under the cursor: clear the hover here
  function clearHoveredModel(id: TreeViewId): void {
    if (hoveredModelId.value === id) {
      hoveredModelId.value = undefined;
    }
  }

  function closeView(id: TreeViewId): void {
    clearHoveredModel(id);
    opened_views.value = opened_views.value.filter((view: ReadonlyOpenedView) => view.id !== id);
  }

  function toggleView(id: TreeViewId): void {
    const index = opened_views.value.findIndex((view: ReadonlyOpenedView) => view.id === id);
    if (index !== -1) {
      closeView(id);
    } else if (id === "main") {
      opened_views.value.unshift({
        type: "object",
        id: "main",
        title: "Objects",
        scrollTop: 0,
        opened: [],
      });
    }
  }

  function addItem(
    geodeObjectType: GeodeObjectType,
    name: DataName,
    dataId: DataId,
    geode_id: GeodeId,
    viewer_object_type: ViewerObjectType,
  ): void {
    // Loading until the import workflow has it in the viewer (see untilLoaded)
    const child: TreeviewChild = {
      title: name,
      id: dataId,
      geode_id,
      viewer_object_type,
      geode_object_type: geodeObjectType,
      loading: true,
    };
    let found = false;
    for (const item of items.value) {
      if (item.title === geodeObjectType) {
        item.children.push(child);
        const options = { numeric: true, sensitivity: "base" as const };
        item.children.sort((childA, childB) =>
          childA.title.localeCompare(childB.title, undefined, options),
        );
        found = true;
        break;
      }
    }
    if (!found) {
      items.value.push({ id: geodeObjectType, title: geodeObjectType, children: [child] });
      const sort_options = { numeric: true, sensitivity: "base" as const };
      items.value.sort((groupA: ReadonlyTreeviewGroup, groupB: ReadonlyTreeviewGroup) =>
        groupA.title.localeCompare(groupB.title, undefined, sort_options),
      );
    }
    selection.value = [...selection.value, dataId];
  }

  // Added as loading, a data stops loading once its import is done, or has failed
  async function untilLoaded<Result>(dataId: DataId, importing: Promise<Result>): Promise<Result> {
    try {
      const result = await importing;
      return result;
    } finally {
      const child = items.value
        .flatMap((group) => group.children)
        .find((childItem) => childItem.id === dataId);
      if (child) {
        child.loading = false;
      }
    }
  }

  function removeItem(dataId: DataId): void {
    clearHoveredModel(dataId);
    for (let index = 0; index < items.value.length; index += 1) {
      const group = items.value[index];
      if (!group) {
        continue;
      }
      const childIndex = group.children.findIndex((child) => child.id === dataId);
      if (childIndex !== -1) {
        group.children.splice(childIndex, 1);
        if (group.children.length === 0) {
          items.value.splice(index, 1);
        }
        selection.value = selection.value.filter((selection_id) => selection_id !== dataId);
        return;
      }
    }
  }

  // The color of an opened tree, undefined while it is closed
  function viewColor(viewId: TreeViewId): CssColor | undefined {
    return opened_views.value.find((view: ReadonlyOpenedView) => view.id === viewId)?.color;
  }

  // The trees of a model share its color: the one of its opened trees (model tree, physical properties)
  function openedModelColor(modelId: ModelId): CssColor | undefined {
    return opened_views.value.find(
      (view: ReadonlyOpenedView) => view.type !== "object" && viewModelId(view) === modelId,
    )?.color;
  }

  // Opens a tree of a model next to the objects tree, or closes it when already opened
  function toggleModelView(view: Omit<OpenedView, "scrollTop" | "opened" | "color">): void {
    const index = opened_views.value.findIndex(
      (openedView: ReadonlyOpenedView) => openedView.id === view.id,
    );
    if (index !== -1) {
      closeView(view.id);
      return;
    }
    additionalPanelWidth.value = panelWidth.value;
    opened_views.value.push({
      ...view,
      scrollTop: 0,
      opened: [],
      color:
        openedModelColor(viewModelId(view)) ??
        nextModelTreeColor(opened_views.value.map((openedView) => openedView.color)),
    });
  }

  function displayAdditionalTree(
    id: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType,
  ): void {
    toggleModelView({
      type: "component",
      id,
      title: title ?? id,
      geode_object_type: geodeObjectType,
    });
  }

  // The physical properties of a model, in their own tree
  function displayPhysicalPropertiesTree(
    modelId: ModelId,
    title: Title | undefined,
    geodeObjectType: GeodeObjectType | undefined,
  ): void {
    toggleModelView({
      type: "physical_properties",
      id: physicalPropertiesViewId(modelId),
      model_id: modelId,
      title: title ?? modelId,
      geode_object_type: geodeObjectType,
    });
  }

  function setCollapsed(id: TreeViewId, collapsed: boolean): void {
    const existing = opened_views.value.find((view: ReadonlyOpenedView) => view.id === id);
    if (existing) {
      existing.collapsed = collapsed;
    }
  }

  function toggleCollapsed(id: TreeViewId): void {
    const existing = opened_views.value.find((view: ReadonlyOpenedView) => view.id === id);
    setCollapsed(id, existing?.collapsed !== true);
  }

  function setAllCollapsed(collapsed: boolean): void {
    for (const view of opened_views.value) {
      if (view.type !== "object") {
        view.collapsed = collapsed;
      }
    }
  }

  function setHoveredModel(id: ModelId | undefined): void {
    hoveredModelId.value = id;
  }

  // The objects tree keeps its place, first: only the model trees move
  function moveView(from_index: TreeViewIndex, to_index: TreeViewIndex): void {
    const moved = opened_views.value[from_index];
    const target = opened_views.value[to_index];
    if (moved && target && moved.id !== "main" && target.id !== "main") {
      const [element] = opened_views.value.splice(from_index, 1);
      if (element) {
        opened_views.value.splice(to_index, 0, element);
      }
    }
  }

  function importStores(snapshot: ReadonlyTreeviewSnapshot | undefined): void {
    if (snapshot?.opened_views) {
      // Copies: the snapshot keeps its views as they were saved
      opened_views.value = withModelTreeColors(
        snapshot.opened_views.map((view) => ({ ...view, opened: [...view.opened] })),
      );
    } else {
      opened_views.value = defaultOpenedViews();
    }
    panelWidth.value = snapshot?.panelWidth ?? PANEL_WIDTH;
    additionalPanelWidth.value = snapshot?.additionalPanelWidth ?? PANEL_WIDTH;
    rowHeights.value = [...(snapshot?.rowHeights ?? [])];
    pendingSelectionIds.value = snapshotSelectionIds(snapshot);
  }

  function finalizeImportSelection(): void {
    const rebuilt: DataId[] = [];
    for (const group of items.value) {
      for (const child of group.children) {
        if (
          pendingSelectionIds.value.length === 0 ||
          pendingSelectionIds.value.includes(child.id)
        ) {
          rebuilt.push(child.id);
        }
      }
    }
    selection.value = rebuilt;
    pendingSelectionIds.value = [];
  }

  function clear(): void {
    items.value = [];
    selection.value = [];
    activeItems.value = [];
    pendingSelectionIds.value = [];
    opened_views.value = defaultOpenedViews();
  }

  function displayFileTree(): void {
    opened_views.value = defaultOpenedViews();
  }

  function setPanelWidth(width: Pixels): void {
    panelWidth.value = width;
  }

  function setAdditionalPanelWidth(width: Pixels): void {
    additionalPanelWidth.value = width;
  }

  function setScrollTop(viewId: TreeViewId, scrollTop: Pixels): void {
    const view = opened_views.value.find(
      (openedView: ReadonlyOpenedView) => openedView.id === viewId,
    );
    if (view) {
      view.scrollTop = scrollTop;
    }
  }

  function setOpened(viewId: TreeViewId, opened: readonly TreeNodeId[]): void {
    const view = opened_views.value.find(
      (openedView: ReadonlyOpenedView) => openedView.id === viewId,
    );
    if (view) {
      view.opened = [...opened];
    }
  }

  function setRowHeights(heights: readonly Pixels[]): void {
    rowHeights.value = [...heights];
  }

  function exportStores(): Omit<TreeviewConfigRecord, "viewer_id"> {
    return {
      opened_views: opened_views.value,
      panelWidth: panelWidth.value,
      additionalPanelWidth: additionalPanelWidth.value,
      selectionIds: selection.value,
      rowHeights: rowHeights.value,
    };
  }

  function renameItem(dataId: DataId, newName: DataName): void {
    for (const group of items.value) {
      const child = group.children.find((childItem) => childItem.id === dataId);
      if (child) {
        child.title = newName;
        const options = { numeric: true, sensitivity: "base" as const };
        group.children.sort((childA, childB) =>
          childA.title.localeCompare(childB.title, undefined, options),
        );
        break;
      }
    }
    for (const view of opened_views.value) {
      if (view.type !== "object" && viewModelId(view) === dataId) {
        view.title = newName;
      }
    }
  }

  return {
    items,
    selection,
    activeItems,
    opened_views,
    panelWidth,
    additionalPanelWidth,
    rowHeights,
    hoveredModelId,
    openedModelColor,
    viewColor,
    setHoveredModel,
    addItem,
    untilLoaded,
    removeItem,
    renameItem,
    displayAdditionalTree,
    displayPhysicalPropertiesTree,
    closeView,
    toggleView,
    setCollapsed,
    toggleCollapsed,
    setAllCollapsed,
    moveView,
    importStores,
    displayFileTree,
    setPanelWidth,
    setAdditionalPanelWidth,
    setScrollTop,
    setOpened,
    setRowHeights,
    exportStores,
    finalizeImportSelection,
    clear,
  };
}

type TreeviewStoreDefinition = ReturnType<typeof defineStore<string, TreeviewStoreSetup>>;

// A viewer keeps the store definition it was given first
const treeviewStoreDefinitions = new Map<ViewerId, TreeviewStoreDefinition>();

// Each viewer has its own tree view: its items, opened views and selection
function useTreeviewStore(viewerId: ViewerId): ReturnType<TreeviewStoreDefinition> {
  let definition = treeviewStoreDefinitions.get(viewerId);
  if (!definition) {
    definition = defineStore(`treeview-${viewerId}`, () => setupTreeviewStore(viewerId));
    treeviewStoreDefinitions.set(viewerId, definition);
  }
  return definition();
}

export { useTreeviewStore };
export type { TreeviewSnapshot };
