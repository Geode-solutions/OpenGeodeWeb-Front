// Third party imports
import type { CRS } from "@geode/opengeodeweb-back/schema_types";

// Local imports
import type { ExtensionId, StoreId } from "@ogw_front/types/identifiers";
import type {
  ExtensionSnapshot,
  Migration,
  Migrations,
  ProjectFile,
  ProjectOwners,
  StoreSnapshot,
  VersionedStore,
} from "@ogw_front/utils/project_file/types";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const LAMBERT: CRS = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const UTM: CRS = { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" };

// A step setting one entry of an object state
function setEntry(key: string, value: number): Migration {
  return (state) => {
    if (typeof state !== "object" || state === null) {
      return state;
    }
    return { ...state, [key]: value };
  };
}

// Adds beta at version 1 -> 2, then gamma at version 2 -> 3
const stepMigrations: Migrations = { 1: setEntry("beta", 1), 2: setEntry("gamma", 2) };

// Only the step 2 -> 3: a state saved at version 1 cannot be upgraded
const missingStepMigrations: Migrations = { 2: setEntry("gamma", 2) };

// A store of the running app at version 1, upgrading a legacy state as is
const legacyOwner: VersionedStore = { snapshotVersion: 1, migrations: { 0: (state) => state } };

function storeOwner(snapshotVersion: number, migrations?: Migrations): VersionedStore {
  return { snapshotVersion, ...(migrations !== undefined && { migrations }) };
}

function projectOwners(
  stores: Record<StoreId, VersionedStore> = {},
  extensions: Record<ExtensionId, Record<StoreId, VersionedStore>> = {},
): ProjectOwners {
  return { stores, extensions };
}

// The owners of a project in the running app: its core stores, no extension
function coreProjectOwners(): ProjectOwners {
  return projectOwners({
    data: useDataStore(),
    dataStyle: useDataStyleStore(),
    crs: useCrsStore(),
    treeview: useTreeviewStore(),
    hybridViewer: useHybridViewerStore(),
    basemap: useBasemapStore(),
  });
}

// A project file at the current format, saved by a test app
function projectFile(
  stores: Record<StoreId, StoreSnapshot> = {},
  extensions: Record<ExtensionId, ExtensionSnapshot> = {},
  projectVersion = 1,
): ProjectFile {
  return { projectVersion, app: { name: "test", version: "1.0.0" }, stores, extensions };
}

// A project saved before versioning: b is in UTM, a in Lambert-93, b is the older
function legacyProject(crs?: { projectCrs?: CRS }): Record<StoreId, unknown> {
  return {
    data: {
      items: [
        { id: "a", crs: LAMBERT, created_at: "2024" },
        { id: "b", crs: UTM, created_at: "2023" },
      ],
    },
    treeview: { items: [] },
    ...(crs !== undefined && { crs }),
  };
}

export {
  LAMBERT,
  UTM,
  coreProjectOwners,
  legacyOwner,
  legacyProject,
  missingStepMigrations,
  projectFile,
  projectOwners,
  stepMigrations,
  storeOwner,
};
