import type {
  CheckedProject,
  ExtensionSnapshot,
  ProjectOwners,
} from "@ogw_front/utils/project_file/types";
import {
  type RegisterableStore,
  exportRegisteredStores,
  importRegisteredStores,
} from "./registry.js";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { PackageVersion } from "@ogw_front/types/server";
import { consola } from "consola";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

interface ExtensionStores {
  version: PackageVersion;
  stores: RegisterableStore[];
}

type ExtensionOwners = ProjectOwners["extensions"][ExtensionId];

// The stores able to read a saved state back
function versionedOwners(stores: readonly RegisterableStore[]): ExtensionOwners {
  const owners: ExtensionOwners = {};
  for (const { $id, exportStores, snapshotVersion, migrations } of stores) {
    if (exportStores !== undefined && snapshotVersion !== undefined) {
      owners[$id] = { snapshotVersion, ...(migrations !== undefined && { migrations }) };
    }
  }
  return owners;
}

// The saved state of an extension, undefined when none of its stores is saved
async function exportExtension(
  { version, stores }: ExtensionStores,
  params: Record<string, unknown>,
): Promise<ExtensionSnapshot | undefined> {
  const snapshot = await exportRegisteredStores(stores, params);
  if (Object.keys(snapshot).length === 0) {
    return undefined;
  }
  return { version, stores: snapshot };
}

interface ExtensionStoresState {
  registered: Map<ExtensionId, ExtensionStores>;
  // The raw entry of every extension of the open project
  saved: Record<ExtensionId, ExtensionSnapshot>;
  // The extensions whose saved entry was fully restored: their live state replaces it
  restored: Set<ExtensionId>;
  isEnabled: (extensionId: ExtensionId) => boolean;
}

function registerExtensionStore(
  { registered }: ExtensionStoresState,
  extensionId: ExtensionId,
  version: PackageVersion,
  store: RegisterableStore,
): void {
  const { stores } = registered.get(extensionId) ?? { stores: [] };
  const others = stores.filter(({ $id }) => $id !== store.$id);
  registered.set(extensionId, { version, stores: [...others, store] });
}

// The state of an extension removed then installed again is not the one of the project
function unregisterExtensionStores(
  { registered, restored }: ExtensionStoresState,
  extensionId: ExtensionId,
): void {
  registered.delete(extensionId);
  restored.delete(extensionId);
}

// A new project: nothing of it is restored yet
function setSavedExtensions(
  state: ExtensionStoresState,
  saved: Record<ExtensionId, ExtensionSnapshot>,
): void {
  state.saved = saved;
  state.restored.clear();
}

function extensionOwners({
  registered,
  isEnabled,
}: ExtensionStoresState): ProjectOwners["extensions"] {
  const owners: ProjectOwners["extensions"] = {};
  for (const [extensionId, { stores }] of registered) {
    const versioned = versionedOwners(stores);
    if (isEnabled(extensionId) && Object.keys(versioned).length > 0) {
      owners[extensionId] = versioned;
    }
  }
  return owners;
}

// An enabled extension replaces what the project holds of it once that was restored
async function exportEntry(
  { registered, saved, restored, isEnabled }: ExtensionStoresState,
  extensionId: ExtensionId,
  params: Record<string, unknown>,
): Promise<ExtensionSnapshot | undefined> {
  const extension = registered.get(extensionId);
  const replacesSaved = saved[extensionId] === undefined || restored.has(extensionId);
  let live: ExtensionSnapshot | undefined = undefined;
  if (extension !== undefined && isEnabled(extensionId) && replacesSaved) {
    live = await exportExtension(extension, params);
  }
  return live ?? saved[extensionId];
}

async function exportExtensionStores(
  state: ExtensionStoresState,
  params: Record<string, unknown> = {},
): Promise<Record<ExtensionId, ExtensionSnapshot>> {
  const entries: Record<ExtensionId, ExtensionSnapshot> = {};
  const extensionIds = new Set([...Object.keys(state.saved), ...state.registered.keys()]);
  await Promise.all(
    [...extensionIds].map(async (extensionId) => {
      const entry = await exportEntry(state, extensionId, params);
      if (entry !== undefined) {
        entries[extensionId] = entry;
      }
    }),
  );
  return entries;
}

async function importExtensionStores(
  { registered, restored }: ExtensionStoresState,
  states: CheckedProject["extensions"],
): Promise<void> {
  await Promise.all(
    Object.entries(states).map(async ([extensionId, snapshot]) => {
      const extension = registered.get(extensionId);
      if (extension !== undefined && (await importRegisteredStores(extension.stores, snapshot))) {
        restored.add(extensionId);
      }
    }),
  );
}

async function clearExtensionStores({ registered }: ExtensionStoresState): Promise<void> {
  const stores = [...registered.values()].flatMap((extension) => extension.stores);
  await Promise.all(
    stores.map(async (store) => {
      // The other stores are still cleared, and the project still resets
      try {
        await store.clear?.();
      } catch (error) {
        consola.error(error);
        useFeedbackStore().add_error(0, "", "Project reset", `"${store.$id}" could not be cleared`);
      }
    }),
  );
}

// The stores each extension registered, and how their state goes in and out of project files
export function useExtensionStores(isEnabled: (extensionId: ExtensionId) => boolean): {
  registerExtensionStore: (
    extensionId: ExtensionId,
    version: PackageVersion,
    store: RegisterableStore,
  ) => void;
  unregisterExtensionStores: (extensionId: ExtensionId) => void;
  extensionOwners: () => ProjectOwners["extensions"];
  setSavedExtensions: (value: Record<ExtensionId, ExtensionSnapshot>) => void;
  exportExtensionStores: (
    params?: Record<string, unknown>,
  ) => Promise<Record<ExtensionId, ExtensionSnapshot>>;
  importExtensionStores: (states: CheckedProject["extensions"]) => Promise<void>;
  clearExtensionStores: () => Promise<void>;
} {
  const state: ExtensionStoresState = {
    registered: new Map(),
    saved: {},
    restored: new Set(),
    isEnabled,
  };
  return {
    registerExtensionStore: registerExtensionStore.bind(undefined, state),
    unregisterExtensionStores: unregisterExtensionStores.bind(undefined, state),
    extensionOwners: extensionOwners.bind(undefined, state),
    setSavedExtensions: setSavedExtensions.bind(undefined, state),
    exportExtensionStores: exportExtensionStores.bind(undefined, state),
    importExtensionStores: importExtensionStores.bind(undefined, state),
    clearExtensionStores: clearExtensionStores.bind(undefined, state),
  };
}
