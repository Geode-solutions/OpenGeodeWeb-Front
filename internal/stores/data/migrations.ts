import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { Migrations } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { z } from "zod";

// A saved row of a data: its other fields are kept as they are
type SavedRow = DataIdentified & Record<string, unknown>;

// Projects saved before data_id existed hold the data id of their rows as `id`
const savedRowSchema = z.union([
  z.looseObject({ data_id: z.string() }),
  z.looseObject({ id: z.string() }),
]);

const legacyDataSchema = z.looseObject({
  items: z.array(savedRowSchema),
  modelComponents: z.array(savedRowSchema),
  modelComponentsRelations: z.array(savedRowSchema),
});

// Projects saved with a single viewer name the block_id of their components `viewer_id`
function componentFromLegacy(component: z.infer<typeof savedRowSchema>): SavedRow {
  const { viewer_id, ...row } = fromLegacyDataId<SavedRow>(component);
  return { ...row, block_id: row.block_id ?? viewer_id };
}

function dataFromLegacy(state: unknown): unknown {
  const legacy = legacyDataSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError("The saved data of this project is not valid.");
  }
  const { items, modelComponents, modelComponentsRelations } = legacy.data;
  return {
    ...legacy.data,
    items: items.map((row) => fromLegacyDataId<SavedRow>(row)),
    modelComponents: modelComponents.map((component) => componentFromLegacy(component)),
    modelComponentsRelations: modelComponentsRelations.map((row) =>
      fromLegacyDataId<SavedRow>(row),
    ),
  };
}

// The migration of each version of the data snapshot, by the version it upgrades from
const migrations: Migrations = { 0: dataFromLegacy };

export { migrations, savedRowSchema };
export type { SavedRow };
