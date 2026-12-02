import type { HybridDbEntry, HybridPart, PartId, vtkActor } from "./vtk_types";
import type { Bounds } from "@kitware/vtk.js/types";

const COORDINATES = 3;
const Z_OFFSET = 2;

function entryParts(entry: HybridDbEntry): HybridPart[] {
  return Object.values(entry.parts);
}

function entryActors(entry: HybridDbEntry): vtkActor[] {
  return entryParts(entry).map((part) => part.actor);
}

// Hidden parts count: the bounds are the geometry ones, like a hidden actor's
function entryBounds(entry: HybridDbEntry): Bounds {
  let bounds: Bounds = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const part of entryParts(entry)) {
    const partBounds = part.polydata.getBounds();
    bounds = [
      Math.min(bounds[0], partBounds[0]),
      Math.max(bounds[1], partBounds[1]),
      Math.min(bounds[2], partBounds[2]),
      Math.max(bounds[3], partBounds[3]),
      Math.min(bounds[4], partBounds[4]),
      Math.max(bounds[5], partBounds[5]),
    ];
  }
  return bounds;
}

function compactZRange(entry: HybridDbEntry): [number, number] {
  let zMin = Infinity;
  let zMax = -Infinity;
  for (const { compactPoints } of entryParts(entry)) {
    for (let index = Z_OFFSET; index < compactPoints.length; index += COORDINATES) {
      zMin = Math.min(zMin, compactPoints[index] ?? zMin);
      zMax = Math.max(zMax, compactPoints[index] ?? zMax);
    }
  }
  return [zMin, zMax];
}

function applyPartVisibility(entry: HybridDbEntry): void {
  for (const part of entryParts(entry)) {
    part.actor.setVisibility(entry.modelVisible && part.componentVisible);
  }
}

// Ids without a part (blocks, collections) are ignored
function setPartsComponentVisibility(
  entry: HybridDbEntry,
  componentIds: Iterable<PartId>,
  visibility: boolean,
): void {
  for (const componentId of componentIds) {
    const part = entry.parts[componentId];
    if (part) {
      part.componentVisible = visibility;
    }
  }
  applyPartVisibility(entry);
}

export {
  applyPartVisibility,
  compactZRange,
  entryActors,
  entryBounds,
  entryParts,
  setPartsComponentVisibility,
};
