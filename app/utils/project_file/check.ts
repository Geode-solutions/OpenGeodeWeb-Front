import {
  type CheckedProject,
  type ExtensionSnapshot,
  PROJECT_VERSION,
  type ProjectFile,
  type ProjectOwners,
  type ProjectVersion,
  type SnapshotVersion,
  type StoreSnapshot,
  type VersionedStore,
} from "@ogw_front/utils/project_file/types";
import type { ExtensionId, StoreId } from "@ogw_front/types/identifiers";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { migrations } from "@ogw_front/utils/project_file/project_migrations";
import { z } from "zod";

const NOT_A_PROJECT = "Not a valid project file.";

// A project saved before versioning has no format: format 0
const LEGACY_PROJECT_VERSION: ProjectVersion = 0;

const versionSchema = z.number().int().nonnegative();

// Unknown entries are kept: the snapshot of an inactive extension is saved back verbatim
const storeSnapshotSchema = z.looseObject({ version: versionSchema, state: z.unknown() });
const extensionSnapshotSchema = z.looseObject({
  version: z.string(),
  stores: z.record(z.string(), storeSnapshotSchema),
});
const projectFileSchema = z.looseObject({
  projectVersion: versionSchema,
  app: z.looseObject({ name: z.string(), version: z.string() }),
  stores: z.record(z.string(), storeSnapshotSchema),
  extensions: z.record(z.string(), extensionSnapshotSchema),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The running app reads projects at the current format
const projectOwner: VersionedStore = {
  snapshotVersion: PROJECT_VERSION,
  migrations,
};

// Runs each step from the saved version up to the current one
function migrate(
  subject: string,
  state: unknown,
  saved: SnapshotVersion,
  owner: VersionedStore,
): unknown {
  let migrated = state;
  for (let version = saved; version < owner.snapshotVersion; version += 1) {
    const migration = owner.migrations?.[version];
    if (migration === undefined) {
      throw new ProjectFileError(
        `Cannot upgrade "${subject}" from version ${version}: no migration.`,
      );
    }
    migrated = migration(migrated);
  }
  return migrated;
}

// The envelope at the current format: a newer format is refused before anything is read
function upgradeProject(raw: Record<string, unknown>): ProjectFile {
  const version = versionSchema.safeParse(raw.projectVersion ?? LEGACY_PROJECT_VERSION);
  if (!version.success) {
    throw new ProjectFileError(NOT_A_PROJECT);
  }
  const saved = version.data;
  if (saved > PROJECT_VERSION) {
    throw new ProjectFileError(
      `This project was saved by a newer version of the app (project format ${saved}); this app supports up to ${PROJECT_VERSION}.`,
    );
  }
  const project = projectFileSchema.safeParse(migrate("project", raw, saved, projectOwner));
  if (!project.success) {
    throw new ProjectFileError(NOT_A_PROJECT);
  }
  return project.data;
}

function upgradeStore(storeId: StoreId, snapshot: StoreSnapshot, owner: VersionedStore): unknown {
  const current = owner.snapshotVersion;
  if (snapshot.version > current) {
    throw new ProjectFileError(
      `This project was saved with a newer version of "${storeId}" (version ${snapshot.version}); this app supports up to version ${current}.`,
    );
  }
  return migrate(storeId, snapshot.state, snapshot.version, owner);
}

// The states of the stores with an owner; the ids of the others are added to skipped
function upgradeStores(
  snapshots: Record<StoreId, StoreSnapshot>,
  ownerOf: (storeId: StoreId) => VersionedStore | undefined,
  skipped: string[],
  prefix = "",
): Record<StoreId, unknown> {
  const states: Record<StoreId, unknown> = {};
  for (const [storeId, snapshot] of Object.entries(snapshots)) {
    const owner = ownerOf(storeId);
    if (owner === undefined) {
      skipped.push(`${prefix}${storeId}`);
    } else {
      states[storeId] = upgradeStore(storeId, snapshot, owner);
    }
  }
  return states;
}

function checkProject(raw: unknown, owners: ProjectOwners): CheckedProject {
  if (!isRecord(raw)) {
    throw new ProjectFileError(NOT_A_PROJECT);
  }
  const project = upgradeProject(structuredClone(raw));
  const skipped: string[] = [];
  const warnings: string[] = [];
  const stores = upgradeStores(
    project.stores,
    (storeId) => owners.stores[storeId] ?? owners.onDemand?.(storeId),
    skipped,
  );
  const extensions: Record<ExtensionId, Record<StoreId, unknown>> = {};
  const saved: Record<ExtensionId, ExtensionSnapshot> = {};
  for (const [extensionId, snapshot] of Object.entries(project.extensions)) {
    saved[extensionId] = snapshot;
    const extensionOwners = owners.extensions[extensionId];
    // An extension without a versioned store cannot read its entry, as one not active
    if (extensionOwners === undefined || Object.keys(extensionOwners).length === 0) {
      warnings.push(
        `This project contains data of "${extensionId}", which is not installed or is disabled: it is kept and saved back unchanged.`,
      );
    } else {
      extensions[extensionId] = upgradeStores(
        snapshot.stores,
        (storeId) => extensionOwners[storeId],
        skipped,
        `${extensionId}/`,
      );
    }
  }
  if (skipped.length > 0) {
    warnings.unshift(`Skipped project data this app doesn't know: ${skipped.join(", ")}.`);
  }
  return { stores, extensions, saved, skipped, warnings };
}

export { NOT_A_PROJECT, checkProject };
