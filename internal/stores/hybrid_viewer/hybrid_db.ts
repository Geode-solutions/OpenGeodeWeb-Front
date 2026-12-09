import type { HybridDb } from "./vtk_types";

// The light entries of the scene, one per data. Its own shared module, so that every slice of the hybrid viewer
// Reads it directly instead of receiving it, without importing scene.ts (which imports them).
// Only adding or removing an entry is reactive: the entries hold vtk objects, stored raw
const useHybridDb = createSharedComposable(() => shallowReactive<HybridDb>({}));

export { useHybridDb };
