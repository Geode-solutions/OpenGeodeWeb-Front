import type { HybridDb } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";

// The light entries of the scene of a viewer, one per data. Its own module, so that every slice of the hybrid
// Viewer reads it directly instead of receiving it, without importing scene.ts (which imports them).
// Only adding or removing an entry is reactive: the entries hold vtk objects, stored raw.
// One instance per viewer, see runInViewerScope
function useHybridDb(viewerId: ViewerId): HybridDb {
  return runInViewerScope(viewerId, "hybridDb", () => shallowReactive<HybridDb>({}));
}

export { useHybridDb };
