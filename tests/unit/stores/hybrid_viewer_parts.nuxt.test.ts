import { describe, expect, test, vi } from "vitest";
import { Resolve } from "@kitware/vtk.js/Rendering/Core/Mapper/CoincidentTopologyHelper";

import {
  compactZRange,
  entryBounds,
  entrySceneBounds,
  setEntryExplodedBounds,
  setEntryModelVisibility,
  setPartsComponentVisibility,
} from "@ogw_internal/stores/hybrid_viewer/parts";
import {
  drawnHeights,
  entryOf,
  partAlongZ,
  polydataAlongZ,
} from "@ogw_tests/unit/helpers/hybrid_parts";
import { mergePolydata } from "@ogw_internal/stores/hybrid_viewer/merge";

vi.setConfig({ testTimeout: 10_000 });

const LOW_TOP = 1;
const HIGH_BOTTOM = 5;
const HIGH_TOP = 7;
const EXPLODED_TOP = 14;
const Z_MIN = 4;
const Z_MAX = 5;
const Z_SCALE = 3;

describe("merged polydata", () => {
  test("points follow each other and cells point to their own points", () => {
    const merged = mergePolydata([
      polydataAlongZ([0, LOW_TOP]),
      polydataAlongZ([HIGH_BOTTOM, HIGH_TOP]),
    ]);

    expect([...merged.getPoints().getData()]).toStrictEqual([
      0,
      0,
      0,
      0,
      0,
      LOW_TOP,
      0,
      0,
      HIGH_BOTTOM,
      0,
      0,
      HIGH_TOP,
    ]);
    expect([...merged.getLines().getData()]).toStrictEqual([2, 0, 1, 2, 2, 3]);
  });

  test("a single polydata is copied, not shared", () => {
    const source = polydataAlongZ([0, LOW_TOP]);

    const merged = mergePolydata([source]);

    expect(merged).not.toBe(source);
    expect(merged.getPoints().getData()).not.toBe(source.getPoints().getData());
  });

  test("no polydata gives an empty one", () => {
    expect(mergePolydata([]).getPoints().getNumberOfPoints()).toBe(0);
  });
});

describe("hybrid entry parts", () => {
  test("an entry draws all its parts with one actor", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP]),
    });

    expect(entry.actor.getMapper()?.getInputData()).toBe(entry.polydata);
    expect(drawnHeights(entry)).toStrictEqual([0, LOW_TOP, HIGH_BOTTOM, HIGH_TOP]);
  });

  test("bounds of an entry span all its parts, hidden ones included", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], false),
    });

    const bounds = entryBounds(entry);

    expect([bounds[Z_MIN], bounds[Z_MAX]]).toStrictEqual([0, HIGH_TOP]);
  });

  test("scene bounds follow the z-scaling of the actor, hidden parts included", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], false),
    });
    entry.actor.setScale(1, 1, Z_SCALE);

    const bounds = entrySceneBounds(entry);

    expect([bounds[Z_MIN], bounds[Z_MAX]]).toStrictEqual([0, HIGH_TOP * Z_SCALE]);
  });

  test("scene bounds of a data flipped along z stay ordered", () => {
    const entry = entryOf({ low: partAlongZ([LOW_TOP, HIGH_TOP]) });
    entry.actor.setScale(1, 1, -Z_SCALE);

    const bounds = entrySceneBounds(entry);

    expect([bounds[Z_MIN], bounds[Z_MAX]]).toStrictEqual([-HIGH_TOP * Z_SCALE, -LOW_TOP * Z_SCALE]);
  });

  test("compact z range spans all the parts", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP]),
    });

    expect(compactZRange(entry)).toStrictEqual([0, HIGH_TOP]);
  });

  test("a hidden component is not drawn", () => {
    const entry = entryOf({ low: partAlongZ([0]), high: partAlongZ([HIGH_TOP]) });

    setPartsComponentVisibility(entry, ["high"], false);

    expect(drawnHeights(entry)).toStrictEqual([0]);
    expect(entry.actor.getVisibility()).toBe(true);
  });

  test("hiding every component hides the actor", () => {
    const entry = entryOf({ low: partAlongZ([0]) });

    setPartsComponentVisibility(entry, ["low"], false);

    expect(entry.actor.getVisibility()).toBe(false);
  });

  test("a hidden model hides its actor", () => {
    const entry = entryOf({ low: partAlongZ([0]) });

    setEntryModelVisibility(entry, false);

    expect(entry.actor.getVisibility()).toBe(false);
  });

  test("showing the model keeps its hidden components hidden", () => {
    const entry = entryOf({ low: partAlongZ([0]), high: partAlongZ([HIGH_TOP]) });

    setPartsComponentVisibility(entry, ["low"], false);
    setEntryModelVisibility(entry, false);
    setEntryModelVisibility(entry, true);

    expect(drawnHeights(entry)).toStrictEqual([HIGH_TOP]);
    expect(entry.actor.getVisibility()).toBe(true);
  });

  test("showing a component of a hidden model keeps it hidden", () => {
    const entry = entryOf({ low: partAlongZ([0], false) }, false);

    setPartsComponentVisibility(entry, ["low"], true);

    expect(entry.actor.getVisibility()).toBe(false);
    expect(entry.parts.low?.componentVisible).toBe(true);
  });

  test("components without a part are ignored", () => {
    const entry = entryOf({ low: partAlongZ([0]) });

    setPartsComponentVisibility(entry, ["block", "collection"], false);

    expect(drawnHeights(entry)).toStrictEqual([0]);
  });

  test("an exploded entry stretches over the z range of all its parts", () => {
    const entry = entryOf({ low: partAlongZ([0, LOW_TOP]), high: partAlongZ([HIGH_TOP]) });

    setEntryExplodedBounds(entry, [0, 0, 0, 0, 0, EXPLODED_TOP]);
    setPartsComponentVisibility(entry, ["high"], false);

    expect(drawnHeights(entry)).toStrictEqual([0, LOW_TOP * 2]);
    expect(entry.parts.low?.polydata.getPoints().getData()[2 + 3]).toBe(LOW_TOP);
  });

  test("an exploded entry is compact again without exploded bounds", () => {
    const entry = entryOf({ low: partAlongZ([0, LOW_TOP]), high: partAlongZ([HIGH_TOP]) });

    setEntryExplodedBounds(entry, [0, 0, 0, 0, 0, EXPLODED_TOP]);
    setEntryExplodedBounds(entry, undefined);

    expect(drawnHeights(entry)).toStrictEqual([0, LOW_TOP, HIGH_TOP]);
  });

  test("lines and points lying on surfaces are drawn in front of them", () => {
    const entry = entryOf({ low: partAlongZ([0, LOW_TOP]) });

    expect(entry.mapper.getResolveCoincidentTopology()).toBe(Resolve.PolygonOffset);
  });
});
