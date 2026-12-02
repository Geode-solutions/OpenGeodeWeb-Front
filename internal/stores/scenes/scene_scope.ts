import { type EffectScope, effectScope } from "vue";
import type { ViewerId } from "./types";

interface SceneScopeEntry {
  scope: EffectScope;
  instances: Map<string, unknown>;
}

const sceneScopes = new Map<ViewerId, SceneScopeEntry>();

function getEntry(viewerId: ViewerId): SceneScopeEntry {
  let entry = sceneScopes.get(viewerId);
  if (!entry) {
    // Detached: the scope must outlive whichever component first asked for it
    entry = { scope: effectScope(true), instances: new Map() };
    sceneScopes.set(viewerId, entry);
  }
  return entry;
}

// Instances are stored type-erased: the caller's (viewerId, key) pair fixes the type
function isInstance<Instance>(_value: unknown, _factory: () => Instance): _value is Instance {
  return true;
}

// One instance per (viewerId, key), created inside the scene's own effectScope.
// Replaces createSharedComposable for per-scene slices.
function runInSceneScope<Instance>(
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
    throw new Error(`Scene instance ${key} is missing`);
  }
  return instance;
}

function disposeSceneScope(viewerId: ViewerId): void {
  const entry = sceneScopes.get(viewerId);
  if (!entry) {
    return;
  }
  entry.scope.stop();
  sceneScopes.delete(viewerId);
}

export { disposeSceneScope, runInSceneScope };
