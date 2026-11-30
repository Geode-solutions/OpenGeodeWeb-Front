import { type EffectScope, effectScope } from "vue";
import type { SceneId } from "./types";

interface SceneScopeEntry {
  scope: EffectScope;
  instances: Map<string, unknown>;
}

const sceneScopes = new Map<SceneId, SceneScopeEntry>();

function getEntry(sceneId: SceneId): SceneScopeEntry {
  let entry = sceneScopes.get(sceneId);
  if (!entry) {
    // Detached: the scope must outlive whichever component first asked for it
    entry = { scope: effectScope(true), instances: new Map() };
    sceneScopes.set(sceneId, entry);
  }
  return entry;
}

// Instances are stored type-erased: the caller's (sceneId, key) pair fixes the type
function isInstance<Instance>(_value: unknown, _factory: () => Instance): _value is Instance {
  return true;
}

// One instance per (sceneId, key), created inside the scene's own effectScope.
// Replaces createSharedComposable for per-scene slices.
function runInSceneScope<Instance>(
  sceneId: SceneId,
  key: string,
  factory: () => Instance,
): Instance {
  const entry = getEntry(sceneId);
  if (!entry.instances.has(key)) {
    entry.instances.set(key, entry.scope.run(factory));
  }
  const instance = entry.instances.get(key);
  if (!isInstance(instance, factory)) {
    throw new Error(`Scene instance ${key} is missing`);
  }
  return instance;
}

function disposeSceneScope(sceneId: SceneId): void {
  const entry = sceneScopes.get(sceneId);
  if (!entry) {
    return;
  }
  entry.scope.stop();
  sceneScopes.delete(sceneId);
}

export { disposeSceneScope, runInSceneScope };
