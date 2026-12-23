import { CHANNELS, buildCellColors, fillRanges } from "./cell_colors";
import type { HybridDbEntry, HybridPart, PartId } from "./vtk_types";
import type { Bounds } from "@kitware/vtk.js/types";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { Resolve } from "@kitware/vtk.js/Rendering/Core/Mapper/CoincidentTopologyHelper";
import { explodeAlongZ } from "./explode";
import { mergePolydata } from "./merge";
import { newInstance as newActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as newDataArray } from "@kitware/vtk.js/Common/Core/DataArray";
import { newInstance as newMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import { newInstance as newPolyData } from "@kitware/vtk.js/Common/DataModel/PolyData";
import { skipHighlights } from "./light_kit";

const Z_MIN_BOUND = 4;
const Z_MAX_BOUND = 5;

function entryParts(entry: HybridDbEntry): HybridPart[] {
  return Object.values(entry.parts);
}

function visibleParts(entry: HybridDbEntry): HybridPart[] {
  return entryParts(entry).filter((part) => part.componentVisible);
}

// The compact bounds of every part, hidden ones included
function partsBounds(entry: HybridDbEntry): Bounds {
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
  const bounds = partsBounds(entry);
  return [bounds[Z_MIN_BOUND], bounds[Z_MAX_BOUND]];
}

// Hidden parts count, like a hidden actor's geometry; an exploded entry spans its exploded z
function entryBounds(entry: HybridDbEntry): Bounds {
  const bounds = partsBounds(entry);
  if (!entry.explodedBounds) {
    return bounds;
  }
  return [
    bounds[0],
    bounds[1],
    bounds[2],
    bounds[3],
    entry.explodedBounds[Z_MIN_BOUND] ?? bounds[Z_MIN_BOUND],
    entry.explodedBounds[Z_MAX_BOUND] ?? bounds[Z_MAX_BOUND],
  ];
}

// The bounds as drawn in the scene: the entry's ones, stretched by the z-scaling of its actor
function entrySceneBounds(entry: HybridDbEntry): Bounds {
  const bounds = entryBounds(entry);
  const zScale = entry.actor.getScale()[2] ?? 1;
  const zFirst = bounds[Z_MIN_BOUND] * zScale;
  const zSecond = bounds[Z_MAX_BOUND] * zScale;
  return [
    bounds[0],
    bounds[1],
    bounds[2],
    bounds[3],
    Math.min(zFirst, zSecond),
    Math.max(zFirst, zSecond),
  ];
}

// The points overlay, if any, shows with the data
function applyEntryVisibility(entry: HybridDbEntry): void {
  const shown = entry.modelVisible && visibleParts(entry).length > 0;
  entry.actor.setVisibility(shown);
  entry.pointsOverlay?.actor.setVisibility(shown && entry.pointsOverlay.visible);
}

// The actor draws the visible parts merged, stretched along z while the data is exploded.
// The compact z range is the one of all the parts, so hiding one does not move the others.
function refreshEntryGeometry(entry: HybridDbEntry): void {
  const visibleEntries = Object.entries(entry.parts).filter(([, part]) => part.componentVisible);
  const merged = mergePolydata(visibleEntries.map(([, part]) => part.polydata));
  if (entry.explodedBounds) {
    const points = merged.getPoints().getData();
    explodeAlongZ(points, points, entry.explodedBounds, compactZRange(entry));
  }
  const { colors, ranges } = buildCellColors(visibleEntries.map(([, part]) => part));
  merged
    .getCellData()
    .setScalars(newDataArray({ name: "colors", numberOfComponents: CHANNELS, values: colors }));
  entry.cellRanges = Object.fromEntries(
    visibleEntries.map(([partId], index) => [partId, ranges[index] ?? []]),
  );
  entry.polydata = merged;
  entry.mapper.setInputData(merged);
  entry.pointsOverlay?.mapper.setInputData(merged);
  applyEntryVisibility(entry);
}

// The parts are merged once, with their component visibility and the exploded bounds already set
function newHybridEntry(
  parts: Record<PartId, HybridPart>,
  modelVisible: boolean,
  explodedBounds?: Readonly<HybridDbEntry["explodedBounds"]>,
): HybridDbEntry {
  const mapper = newMapper();
  // Each part is drawn in its own color, carried by the cells
  mapper.setScalarModeToUseCellData();
  mapper.setColorModeToDirectScalars();
  // As the viewer does, corners and lines lying on surfaces are drawn in front of them instead of
  // Fighting with them for depth (vtk.js leaves it off by default, VTK turns it on)
  mapper.setResolveCoincidentTopology(Resolve.PolygonOffset);
  skipHighlights(mapper);
  const actor = newActor();
  actor.setMapper(mapper);
  const entry: HybridDbEntry = {
    actor,
    mapper,
    // Replaced by the merged parts below
    polydata: newPolyData(),
    cellRanges: {},
    parts,
    modelVisible,
    explodedBounds: explodedBounds && [...explodedBounds],
    pointsOverlay: undefined,
    componentTypes: undefined,
  };
  refreshEntryGeometry(entry);
  return entry;
}

function setEntryModelVisibility(entry: HybridDbEntry, visibility: boolean): void {
  entry.modelVisible = visibility;
  applyEntryVisibility(entry);
}

// Ids without a part (collections, blocks without mesh) are ignored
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
  refreshEntryGeometry(entry);
}

// The parts take color at once, without merging the geometry again; ids without a part are ignored
// Every part takes its own color, uploaded once
function setPartsColors(entry: HybridDbEntry, colors: Readonly<Record<PartId, ColorRGBA>>): void {
  const scalars = entry.polydata.getCellData().getScalars();
  const cellColors = scalars.getData();
  for (const [partId, color] of Object.entries(colors)) {
    const part = entry.parts[partId];
    if (part) {
      part.color = color;
      fillRanges(cellColors, entry.cellRanges[partId] ?? [], color);
    }
  }
  // The alpha range is cached on the array: vtk.js reads it to tell whether the actor is translucent
  scalars.dataChange();
  // VTK uploads the colors again only when the polydata itself is modified, not its arrays
  entry.polydata.modified();
}

// Undefined bounds make the entry compact again
function setEntryExplodedBounds(
  entry: HybridDbEntry,
  explodedBounds: Readonly<HybridDbEntry["explodedBounds"]>,
): void {
  entry.explodedBounds = explodedBounds && [...explodedBounds];
  refreshEntryGeometry(entry);
}

export {
  applyEntryVisibility,
  compactZRange,
  entryBounds,
  entrySceneBounds,
  newHybridEntry,
  setEntryExplodedBounds,
  setEntryModelVisibility,
  setPartsColors,
  setPartsComponentVisibility,
};
