import type { ExtensionId, StoreId } from "@ogw_front/types/identifiers";
import {
  type ExtensionSnapshot,
  type Migrations,
  PROJECT_VERSION,
  type ProjectFile,
  type SnapshotVersion,
  type StoreSnapshot,
} from "@ogw_front/utils/project_file/types";
import { consola } from "consola";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// A store takes the snapshot of its importStores as unknown, and checks it
interface RegisterableStore {
  $id: StoreId;
  exportStores?: (params?: Record<string, unknown>) => Promise<unknown>;
  importStores?: (snapshot: unknown) => Promise<void> | void;
  // The version of what exportStores returns, and how older saved states upgrade to it
  snapshotVersion?: SnapshotVersion;
  migrations?: Migrations;
  // Empties the store, before a project is loaded
  clear?: () => Promise<void> | void;
}

async function exportRegisteredStores(
  stores: readonly RegisterableStore[],
  params: Record<string, unknown> = {},
): Promise<Record<StoreId, StoreSnapshot>> {
  const snapshot: Record<StoreId, StoreSnapshot> = {};

  await Promise.all(
    stores.map(async (store: RegisterableStore) => {
      // A store without a version could not be read back: it is not saved
      const version = store.snapshotVersion;
      if (!store.exportStores || version === undefined) {
        return;
      }
      const storeId = store.$id;
      try {
        const state = await store.exportStores(params);
        // A store with nothing to save is left out of the project
        if (state !== undefined) {
          snapshot[storeId] = { version, state };
        }
      } catch {
        // Ignore stores that fail to export; other stores still complete independently.
      }
    }),
  );
  return snapshot;
}

// The whole project file: the registered stores and the saved state of the extensions
async function exportProjectFile(
  stores: readonly RegisterableStore[],
  extensions: Record<ExtensionId, ExtensionSnapshot>,
  params: Record<string, unknown> = {},
): Promise<ProjectFile> {
  const { PROJECT, VERSION } = useRuntimeConfig().public;
  const version = typeof VERSION === "string" ? VERSION : "unknown";
  return {
    projectVersion: PROJECT_VERSION,
    app: { name: PROJECT, version },
    stores: await exportRegisteredStores(stores, params),
    extensions,
  };
}

// The stores of restoredIds were restored by the caller: neither imported nor missing
// Resolves to false when a store could not be restored
async function importRegisteredStores(
  stores: readonly RegisterableStore[],
  snapshot: Record<StoreId, unknown> | undefined,
  restoredIds: readonly StoreId[] = [],
): Promise<boolean> {
  if (!snapshot) {
    return true;
  }

  const missingStoreIds: StoreId[] = [];
  let allRestored = true;

  await Promise.all(
    stores.map(async (store: RegisterableStore) => {
      const storeId = store.$id;
      if (!store.importStores || restoredIds.includes(storeId)) {
        return;
      }
      if (snapshot[storeId] === undefined) {
        missingStoreIds.push(storeId);
        return;
      }
      try {
        await store.importStores(snapshot[storeId]);
      } catch (error) {
        // The other stores still complete independently
        consola.error(error);
        allRestored = false;
        useFeedbackStore().add_error(0, "", "Project import", `"${storeId}" could not be restored`);
      }
    }),
  );

  if (missingStoreIds.length > 0) {
    consola.warn(`Stores not found in snapshot: ${missingStoreIds.join(", ")}`);
  }
  return allRestored;
}

export { exportProjectFile, exportRegisteredStores, importRegisteredStores };
export type { RegisterableStore };
