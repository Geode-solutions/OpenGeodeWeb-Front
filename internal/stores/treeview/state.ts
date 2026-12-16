import type { CssColor, Pixels } from "@ogw_front/types/ui";
import type { ModelId, TreeNodeId } from "@ogw_front/types/identifiers";
import type { PendingImport, TreeviewGroup, TreeviewState } from "./types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { OpenedView } from "@ogw_internal/database/tables/treeview_config";
import { nextModelTreeColor } from "@ogw_front/utils/treeview";
import { ref } from "vue";

const PANEL_WIDTH: Pixels = 300;

function defaultOpenedViews(): OpenedView[] {
  return [{ type: "object", id: "main", title: "Objects", scrollTop: 0, opened: [] }];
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

function useTreeviewState(): TreeviewState {
  return {
    items: ref<TreeviewGroup[]>([]),
    selection: ref<DataId[]>([]),
    activeItems: ref<TreeNodeId[]>([]),
    opened_views: ref<OpenedView[]>(defaultOpenedViews()),
    panelWidth: ref(PANEL_WIDTH),
    additionalPanelWidth: ref(PANEL_WIDTH),
    isImporting: ref(false),
    pendingImports: ref<PendingImport[]>([]),
    newDataIds: ref<DataId[]>([]),
    revealedGroups: ref<GeodeObjectType[]>([]),
    rowToReveal: ref<TreeNodeId | undefined>(undefined),
    pendingSelectionIds: ref<DataId[]>([]),
    rowHeights: ref<Pixels[]>([]),
    hoveredModelId: ref<ModelId | undefined>(undefined),
  };
}

export { PANEL_WIDTH, defaultOpenedViews, useTreeviewState, withModelTreeColors };
