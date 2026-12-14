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

function dataFromLegacy(state: unknown): unknown {
  const legacy = legacyDataSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError("The saved data of this project is not valid.");
  }
  const { items, modelComponents, modelComponentsRelations } = legacy.data;
  return {
    ...legacy.data,
    items: items.map((row) => fromLegacyDataId<SavedRow>(row)),
    modelComponents: modelComponents.map((row) => fromLegacyDataId<SavedRow>(row)),
    modelComponentsRelations: modelComponentsRelations.map((row) =>
      fromLegacyDataId<SavedRow>(row),
    ),
  };
}

// The migration of each version of the data snapshot, by the version it upgrades from
const dataMigrations: Migrations = { 0: dataFromLegacy };

export { dataMigrations, savedRowSchema };
export type { SavedRow };
