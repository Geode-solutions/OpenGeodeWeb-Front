import { type EffectScope, effectScope } from "vue";
import {
  type StoreDefinition,
  type StoreGeneric,
  type _ExtractActionsFromSetupStore,
  type _ExtractGettersFromSetupStore,
  type _ExtractStateFromSetupStore,
  defineStore,
  getActivePinia,
} from "pinia";
import type { StoreId } from "@ogw_front/types/identifiers";
import type { VersionedStore } from "@ogw_front/utils/project_file/types";
import type { ViewerId } from "./types";
import { useAppStore } from "@ogw_front/stores/app";

interface ViewerScopeEntry {
  scope: EffectScope;
  instances: Map<string, unknown>;
}

const viewerScopes = new Map<ViewerId, ViewerScopeEntry>();

function getEntry(viewerId: ViewerId): ViewerScopeEntry {
  let entry = viewerScopes.get(viewerId);
  if (!entry) {
    // Detached: the scope must outlive whichever component first asked for it
    entry = { scope: effectScope(true), instances: new Map() };
    viewerScopes.set(viewerId, entry);
  }
  return entry;
}

// Instances are stored type-erased: the caller's (viewerId, key) pair fixes the type
function isInstance<Instance>(_value: unknown, _factory: () => Instance): _value is Instance {
  return true;
}

// One instance per (viewerId, key), created inside the viewer's own effectScope.
// Replaces createSharedComposable for per-viewer slices. The slices of a store (such as the hybrid viewer ones) use
// It rather than being merged into the parent store, or being stores of their own: sibling slices can then read each
// Other directly without importing the parent store, which would create an import cycle. A Pinia store would work
// Too, but its $id/$patch/... properties would leak into the spread of the composed store and collapse its
// Inferred type.
function runInViewerScope<Instance>(
  viewerId: ViewerId,
  key: string,
  factory: () => Instance,
): Instance {
  const entry = getEntry(viewerId);
  if (!entry.instances.has(key)) {
    entry.instances.set(key, entry.scope.run(factory));
  }
  const instance = entry.instances.get(key);
  if (!isInstance(instance, factory)) {
    throw new Error(`Viewer instance ${key} is missing`);
  }
  return instance;
}

function disposeViewerScope(viewerId: ViewerId): void {
  const entry = viewerScopes.get(viewerId);
  if (!entry) {
    return;
  }
  entry.scope.stop();
  viewerScopes.delete(viewerId);
}

// A store of a closed viewer goes with its state: a store opened again under the same id would be hydrated from
// It, and a viewer opened again under the same id would show the view of the closed viewer
function disposeViewerStore(store: Pick<StoreGeneric, "$id" | "$dispose">): void {
  store.$dispose();
  const pinia = getActivePinia();
  if (pinia) {
    Reflect.deleteProperty(pinia.state.value, store.$id);
  }
}

// A viewer scope exists from the first store of the viewer to its disposal: what awaits across a viewer close
// Checks it to drop the work it was doing for a viewer that is gone
function isViewerScopeAlive(viewerId: ViewerId): boolean {
  return viewerScopes.has(viewerId);
}

function viewerStoreId(prefix: string, viewerId: ViewerId): StoreId {
  return `${prefix}-${viewerId}`;
}

type ViewerStoreDefinition<Setup> = StoreDefinition<
  string,
  _ExtractStateFromSetupStore<Setup>,
  _ExtractGettersFromSetupStore<Setup>,
  _ExtractActionsFromSetupStore<Setup>
>;

interface ViewerStoreFactory<Setup> {
  use: (viewerId: ViewerId) => ReturnType<ViewerStoreDefinition<Setup>>;
  dispose: (viewerId: ViewerId) => void;
}

// The disposal of every per-viewer store, in the order the stores were defined. A store is defined after the
// Stores it uses (its module imports them first), so disposing in reverse order disposes a store before what it
// Uses. Registering here, rather than importing each store, keeps the viewers store out of an import cycle with
// The per-viewer stores
const viewerStoreDisposers = new Set<(viewerId: ViewerId) => void>();

function registerViewerStoreDisposer(dispose: (viewerId: ViewerId) => void): void {
  viewerStoreDisposers.add(dispose);
}

// Disposes the stores the viewer used, and none of the stores that were never defined
function disposeViewerStoresOf(viewerId: ViewerId): void {
  for (const dispose of [...viewerStoreDisposers].toReversed()) {
    dispose(viewerId);
  }
}

// What reads the saved states of each per-viewer store saved in projects, by prefix: a project may hold the stores of viewers that are
// Not open, and reading it must not open them
const viewerStoreVersions = new Map<string, VersionedStore>();

// The reader of a state saved by a store of any viewer, undefined for the other stores
function viewerStoreOwner(storeId: StoreId): VersionedStore | undefined {
  for (const [prefix, versioned] of viewerStoreVersions) {
    if (storeId.startsWith(viewerStoreId(prefix, ""))) {
      return versioned;
    }
  }
  return undefined;
}

// One store per viewer, named `<prefix>-<viewerId>`. A viewer keeps the definition it was given first, and
// Drops it with the store when the viewer closes: the definition closes over the viewer's setup, so keeping it
// Would keep that viewer's state alive forever
function defineViewerStore<Setup>(
  prefix: string,
  setup: (viewerId: ViewerId) => Setup,
  versioned?: VersionedStore,
): ViewerStoreFactory<Setup> {
  const definitions = new Map<ViewerId, ViewerStoreDefinition<Setup>>();
  if (versioned !== undefined) {
    viewerStoreVersions.set(prefix, versioned);
  }

  function use(viewerId: ViewerId): ReturnType<ViewerStoreDefinition<Setup>> {
    let definition = definitions.get(viewerId);
    if (!definition) {
      definition = defineStore(viewerStoreId(prefix, viewerId), (): Setup => ({
        ...setup(viewerId),
        ...versioned,
      }));
      definitions.set(viewerId, definition);
    }
    return definition();
  }

  // A viewer that never used the store has nothing to dispose: the store is not created just to be disposed
  function dispose(viewerId: ViewerId): void {
    const definition = definitions.get(viewerId);
    if (!definition) {
      return;
    }
    const store = definition();
    disposeViewerStore(store);
    useAppStore().unregisterStore(store.$id);
    definitions.delete(viewerId);
  }

  registerViewerStoreDisposer(dispose);

  return { use, dispose };
}

export {
  defineViewerStore,
  disposeViewerScope,
  disposeViewerStore,
  disposeViewerStoresOf,
  isViewerScopeAlive,
  registerViewerStoreDisposer,
  runInViewerScope,
  viewerStoreOwner,
};
export type { ViewerStoreFactory };
