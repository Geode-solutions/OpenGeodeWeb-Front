import { type EffectScope, effectScope } from "vue";
import type { ViewerId } from "./types";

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
// Replaces createSharedComposable for per-viewer slices.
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

export { disposeViewerScope, runInViewerScope };
