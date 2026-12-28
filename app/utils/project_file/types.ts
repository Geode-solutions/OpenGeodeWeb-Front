import type { ExtensionId, StoreId } from "@ogw_front/types/identifiers";

// The format of a whole project file
type ProjectVersion = number;

// The format of the saved state of one store
type SnapshotVersion = number;

// Upgrades a saved state from version n to n + 1
type Migration = (state: unknown) => unknown;

// The migration of each version, by the version it upgrades from
type Migrations = Readonly<Record<SnapshotVersion, Migration>>;

interface StoreSnapshot {
  version: SnapshotVersion;
  state: unknown;
}

interface ExtensionSnapshot {
  version: string;
  stores: Record<StoreId, StoreSnapshot>;
}

interface ProjectFile {
  projectVersion: ProjectVersion;
  app: { name: string; version: string };
  stores: Record<StoreId, StoreSnapshot>;
  extensions: Record<ExtensionId, ExtensionSnapshot>;
}

// What a store of the running app declares about its saved state
interface VersionedStore {
  snapshotVersion: SnapshotVersion;
  migrations?: Migrations;
}

// The stores able to read a project: the host ones and those of the active extensions able to read their entry
interface ProjectOwners {
  stores: Record<StoreId, VersionedStore>;
  // The stores the app creates on demand, as those of a viewer: they read a project without being created
  onDemand?: (storeId: StoreId) => VersionedStore | undefined;
  extensions: Record<ExtensionId, Record<StoreId, VersionedStore>>;
}

// A project ready to restore: every state at the version of its store
interface CheckedProject {
  stores: Record<StoreId, unknown>;
  extensions: Record<ExtensionId, Record<StoreId, unknown>>;
  // The raw entry of every extension of the file: what is saved back when its state is not restored
  saved: Record<ExtensionId, ExtensionSnapshot>;
  // The store entries left out as this app doesn't know them: saving over the file would lose them
  skipped: string[];
  warnings: string[];
}

const PROJECT_VERSION: ProjectVersion = 1;

export type {
  CheckedProject,
  ExtensionSnapshot,
  Migration,
  Migrations,
  ProjectFile,
  ProjectOwners,
  ProjectVersion,
  SnapshotVersion,
  StoreSnapshot,
  VersionedStore,
};
export { PROJECT_VERSION };
