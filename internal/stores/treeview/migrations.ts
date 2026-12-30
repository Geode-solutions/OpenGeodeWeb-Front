import type { Migrations } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { z } from "zod";

const INVALID_TREE = "The saved tree of this project is not valid.";

// Projects saved before selectionIds existed hold the selection as ids or as `{ id }` items
const legacySelectionItemSchema = z.union([z.string(), z.looseObject({ id: z.string() })]);
const legacyTreeviewSchema = z.looseObject({
  selection: z.array(legacySelectionItemSchema).optional(),
  selectionIds: z.array(z.string()).optional(),
});

function treeviewFromLegacy(state: unknown): unknown {
  const legacy = legacyTreeviewSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError(INVALID_TREE);
  }
  const { selection, ...treeview } = legacy.data;
  if (treeview.selectionIds !== undefined || selection === undefined) {
    return treeview;
  }
  const selectionIds = selection.map((item) => (typeof item === "string" ? item : item.id));
  return { ...treeview, selectionIds };
}

// The physical properties of a model were in a view of their own, which named its model
const PHYSICAL_PROPERTIES_VIEW = "physical_properties";
const splitViewSchema = z.looseObject({
  type: z.string(),
  id: z.string(),
  model_id: z.string().optional(),
  opened: z.array(z.string()),
});
const splitTreeviewSchema = z.looseObject({ opened_views: z.array(splitViewSchema).optional() });
type SplitView = z.infer<typeof splitViewSchema>;

// A model gets one view, at the place of the first of its two, with the rows opened in both
function withMergedModelViews(views: readonly SplitView[]): SplitView[] {
  const merged = new Map<string, SplitView>();
  for (const { model_id: modelId, ...view } of views) {
    const isPhysicalProperties = view.type === PHYSICAL_PROPERTIES_VIEW;
    const id = isPhysicalProperties && modelId !== undefined ? modelId : view.id;
    const type = isPhysicalProperties ? "component" : view.type;
    const other = merged.get(id);
    const opened = [...(other?.opened ?? []), ...view.opened];
    merged.set(id, { ...view, ...other, id, type, opened });
  }
  return [...merged.values()];
}

function treeviewWithMergedModelViews(state: unknown): unknown {
  const saved = splitTreeviewSchema.safeParse(state);
  if (!saved.success) {
    throw new ProjectFileError(INVALID_TREE);
  }
  const { opened_views: views, ...treeview } = saved.data;
  if (views === undefined) {
    return treeview;
  }
  return { ...treeview, opened_views: withMergedModelViews(views) };
}

// The migration of each version of the treeview snapshot, by the version it upgrades from
const migrations: Migrations = { 0: treeviewFromLegacy, 1: treeviewWithMergedModelViews };

export { migrations };
