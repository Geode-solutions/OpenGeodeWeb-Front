import { INITIAL_VIEWER_ID, SINGLE_VIEWER } from "@ogw_internal/stores/viewers/types";
import type { Migrations, ProjectFile, StoreSnapshot } from "@ogw_front/utils/project_file/types";
import { crsEntrySchema, oldestCrs } from "@ogw_front/utils/crs";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { StoreId } from "@ogw_front/types/identifiers";
import { z } from "zod";

// A project saved before versioning: the state of each store, by store id
const legacyProjectSchema = z.record(z.string(), z.unknown());

// What the project CRS fallback reads of a legacy data item
const legacyCrsItemSchema = z.object({
  crs: crsEntrySchema.optional(),
  created_at: z.string().default(""),
});

const legacyDataSchema = z.object({ items: z.array(z.unknown()) });
const legacyCrsSchema = z.object({ projectCrs: crsEntrySchema.optional() });

// Projects saved before the project CRS was stored: the CRS of the oldest georeferenced data
function legacyProjectCrs(legacy: Record<StoreId, unknown>): CRS | undefined {
  const data = legacyDataSchema.safeParse(legacy.data);
  const items = data.success ? data.data.items : [];
  return oldestCrs(items.flatMap((item) => legacyCrsItemSchema.safeParse(item).data ?? []));
}

// The stores a project saved with a single viewer holds under their own name: each viewer has its own since
const SINGLE_VIEWER_STORES: ReadonlySet<StoreId> = new Set([
  "treeview",
  "hybridViewer",
  "dataStyle",
]);

// A project saved with a single viewer opens as viewer_1, showing all its data with the stores of that viewer
function withViewers(legacy: Record<StoreId, unknown>): Record<StoreId, unknown> {
  if (legacy.viewers !== undefined) {
    return legacy;
  }
  const states: Record<StoreId, unknown> = { viewers: structuredClone(SINGLE_VIEWER) };
  for (const [storeId, state] of Object.entries(legacy)) {
    const isViewerStore = SINGLE_VIEWER_STORES.has(storeId);
    states[isViewerStore ? `${storeId}-${INITIAL_VIEWER_ID}` : storeId] = state;
  }
  return states;
}

function legacyToProject(raw: unknown): ProjectFile {
  const legacy = withViewers(legacyProjectSchema.parse(raw));
  const stores: Record<StoreId, StoreSnapshot> = Object.fromEntries(
    Object.entries(legacy).map(([storeId, state]) => [storeId, { version: 0, state }]),
  );
  if (legacyCrsSchema.safeParse(legacy.crs).data?.projectCrs === undefined) {
    stores.crs = { version: 0, state: { projectCrs: legacyProjectCrs(legacy) } };
  }
  return {
    projectVersion: 1,
    app: { name: "unknown", version: "unknown" },
    stores,
    extensions: {},
  };
}

// The migration of each project format, by the format it upgrades from
const migrations: Migrations = { 0: legacyToProject };

export { migrations };
