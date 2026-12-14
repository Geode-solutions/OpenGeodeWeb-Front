import { type SavedRow, savedRowSchema } from "@ogw_internal/stores/data/migrations";
import type { Migrations } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";
import { z } from "zod";

// Styles by data id: projects saved before data_id existed hold them with an `id`.
// Projects saved before the styles by component type (2026-04) have none
const legacyDataStyleSchema = z.looseObject({
  styles: z.record(z.string(), savedRowSchema),
  modelComponentTypeStyles: z.record(z.string(), z.unknown()).default({}),
});

function dataStyleFromLegacy(state: unknown): unknown {
  const legacy = legacyDataStyleSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError("The saved styles of this project are not valid.");
  }
  const styles = Object.fromEntries(
    Object.entries(legacy.data.styles).map(([dataId, style]) => [
      dataId,
      { ...fromLegacyDataId<SavedRow>(style), data_id: dataId },
    ]),
  );
  return { ...legacy.data, styles };
}

// The migration of each version of the styles snapshot, by the version it upgrades from
const dataStyleMigrations: Migrations = { 0: dataStyleFromLegacy };

export { dataStyleMigrations };
