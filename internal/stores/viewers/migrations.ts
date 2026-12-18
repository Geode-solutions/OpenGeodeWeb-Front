import type { Migrations } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { z } from "zod";

// The viewers of a project saved before versioning. Their ids name the stores of each viewer
const legacyViewerSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  view_id: z.string(),
});
const viewerIdsSchema = z.array(z.string());
const legacyLinkSchema = z.looseObject({ id: z.string(), viewerIds: viewerIdsSchema });
const legacyViewersSchema = z.looseObject({
  viewers: z.array(legacyViewerSchema),
  links: z.array(legacyLinkSchema),
  counter: z.number().int().nonnegative(),
});

function viewersFromLegacy(state: unknown): unknown {
  const legacy = legacyViewersSchema.safeParse(state);
  if (!legacy.success) {
    throw new ProjectFileError("The saved viewers of this project are not valid.");
  }
  return legacy.data;
}

// The migration of each version of the viewers snapshot, by the version it upgrades from
const migrations: Migrations = { 0: viewersFromLegacy };

export { migrations };
