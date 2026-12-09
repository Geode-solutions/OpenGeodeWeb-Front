import { describe, expect, test, vi } from "vitest";

import {
  RGB_MAX,
  drawnCellColors,
  entryOf,
  partAlongZ,
  partWithCorner,
  partWithFaces,
} from "@ogw_tests/unit/helpers/hybrid_parts";
import {
  setPartsColors,
  setPartsComponentVisibility,
} from "@ogw_internal/stores/hybrid_viewer/parts";

vi.setConfig({ testTimeout: 10_000 });

const LOW_TOP = 1;
const HIGH_BOTTOM = 5;
const HIGH_TOP = 7;
const RED_CELL = [RGB_MAX, 0, 0];
const GREEN_CELL = [0, RGB_MAX, 0];
const BLUE_CELL = [0, 0, RGB_MAX];
const RED = { red: RGB_MAX, green: 0, blue: 0 };
const GREEN = { red: 0, green: RGB_MAX, blue: 0 };
const BLUE = { red: 0, green: 0, blue: RGB_MAX };

describe("hybrid entry colors", () => {
  test("each part's cells are drawn in its color", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP], true, RED),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], true, BLUE),
    });

    expect(drawnCellColors(entry)).toStrictEqual([RED_CELL, BLUE_CELL]);
  });

  test("colors follow the cell order: vertices first, then lines", () => {
    const entry = entryOf({
      corner: partWithCorner(RED),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], true, BLUE),
    });

    expect(drawnCellColors(entry)).toStrictEqual([RED_CELL, RED_CELL, BLUE_CELL]);
  });

  test("a part recolored in place keeps the color array", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP], true, RED),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], true, BLUE),
    });
    const colors = entry.polydata.getCellData().getScalars();

    setPartsColors(entry, { high: GREEN });

    expect(entry.polydata.getCellData().getScalars()).toBe(colors);
    expect(drawnCellColors(entry)).toStrictEqual([RED_CELL, GREEN_CELL]);
  });

  test("a hidden part recolored shows its new color once shown", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP], true, RED),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP], false, BLUE),
    });

    setPartsColors(entry, { high: GREEN });
    setPartsComponentVisibility(entry, ["high"], true);

    expect(drawnCellColors(entry)).toStrictEqual([RED_CELL, GREEN_CELL]);
  });

  test("colors of unknown parts are ignored", () => {
    const entry = entryOf({ low: partAlongZ([0, LOW_TOP], true, RED) });

    setPartsColors(entry, { block: GREEN });

    expect(drawnCellColors(entry)).toStrictEqual([RED_CELL]);
  });

  test("colors follow the vtk.js cell order: polygons before strips", () => {
    const entry = entryOf({
      strip: partWithFaces("Strips", RED),
      polygon: partWithFaces("Polys", BLUE),
    });

    expect(drawnCellColors(entry)).toStrictEqual([BLUE_CELL, RED_CELL]);
  });

  test("a recolored part marks the drawn polydata modified, so vtk.js uploads the new colors", () => {
    const entry = entryOf({ low: partAlongZ([0, LOW_TOP], true, RED) });
    const modifiedTime = entry.polydata.getMTime();

    setPartsColors(entry, { low: GREEN });

    expect(entry.polydata.getMTime()).toBeGreaterThan(modifiedTime);
  });
});
