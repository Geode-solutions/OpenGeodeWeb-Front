import type { Migrations } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { z } from "zod";

// Projects saved before selectionIds existed hold the selection as ids or as `{ id }` items
const legacySelectionItemSchema = z.union([z.string(), z.looseObject({ id: z.string() })]);
const legacyTreeviewSchema = z.looseObject({
  selection: z.array(legacySelectionItemSchema).optional(),
  selectionIds: z.array(z.string()).optional(),
});

function treeviewFromLegacy(state: unknown): unknown {
  const legacy = legacyTreeviewSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError("The saved tree of this project is not valid.");
  }
  const { selection, ...treeview } = legacy.data;
  if (treeview.selectionIds !== undefined || selection === undefined) {
    return treeview;
  }
  const selectionIds = selection.map((item) => (typeof item === "string" ? item : item.id));
  return { ...treeview, selectionIds };
}

// The migration of each version of the treeview snapshot, by the version it upgrades from
const treeviewMigrations: Migrations = { 0: treeviewFromLegacy };

export { treeviewMigrations };
