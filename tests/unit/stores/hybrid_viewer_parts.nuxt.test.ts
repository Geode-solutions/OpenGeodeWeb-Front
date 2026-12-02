import { describe, expect, test, vi } from "vitest";

import {
  applyPartVisibility,
  compactZRange,
  entryBounds,
  setPartsComponentVisibility,
} from "@ogw_internal/stores/hybrid_viewer/parts";
import { entryOf, partAlongZ } from "@ogw_tests/unit/helpers/hybrid_parts";

vi.setConfig({ testTimeout: 10_000 });

const LOW_TOP = 1;
const HIGH_BOTTOM = 5;
const HIGH_TOP = 7;
const Z_MIN = 4;
const Z_MAX = 5;

describe("hybrid entry parts", () => {
  test("bounds of an entry span all its parts", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP]),
    });

    const bounds = entryBounds(entry);

    expect([bounds[Z_MIN], bounds[Z_MAX]]).toStrictEqual([0, HIGH_TOP]);
  });

  test("compact z range spans all the parts", () => {
    const entry = entryOf({
      low: partAlongZ([0, LOW_TOP]),
      high: partAlongZ([HIGH_BOTTOM, HIGH_TOP]),
    });

    expect(compactZRange(entry)).toStrictEqual([0, HIGH_TOP]);
  });

  test("a hidden model hides every part", () => {
    const entry = entryOf({ low: partAlongZ([0]), high: partAlongZ([HIGH_TOP]) }, false);

    applyPartVisibility(entry);

    expect(Object.values(entry.parts).map((part) => part.actor.getVisibility())).toStrictEqual([
      false,
      false,
    ]);
  });

  test("a visible model shows only its visible components", () => {
    const entry = entryOf({ low: partAlongZ([0], false), high: partAlongZ([HIGH_TOP]) });

    applyPartVisibility(entry);

    expect(Object.values(entry.parts).map((part) => part.actor.getVisibility())).toStrictEqual([
      false,
      true,
    ]);
  });

  test("showing the model keeps its hidden components hidden", () => {
    const entry = entryOf({ low: partAlongZ([0]), high: partAlongZ([HIGH_TOP]) });

    setPartsComponentVisibility(entry, ["low"], false);
    entry.modelVisible = false;
    applyPartVisibility(entry);
    entry.modelVisible = true;
    applyPartVisibility(entry);

    expect(Object.values(entry.parts).map((part) => part.actor.getVisibility())).toStrictEqual([
      false,
      true,
    ]);
  });

  test("showing a component of a hidden model keeps it hidden", () => {
    const entry = entryOf({ low: partAlongZ([0], false) }, false);

    setPartsComponentVisibility(entry, ["low"], true);

    expect(entry.parts.low?.actor.getVisibility()).toBe(false);
    expect(entry.parts.low?.componentVisible).toBe(true);
  });

  test("components without a part are ignored", () => {
    const entry = entryOf({ low: partAlongZ([0]) });

    setPartsComponentVisibility(entry, ["block", "collection"], false);

    expect(entry.parts.low?.actor.getVisibility()).toBe(true);
  });
});
