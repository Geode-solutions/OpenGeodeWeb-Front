import { describe, expect, test } from "vitest";
import { lightViewableAlongZ } from "@ogw_tests/unit/helpers/hybrid_scene";
import { sharedPolydata } from "@ogw_internal/stores/hybrid_viewer/polydata_cache";

const PART_ID = "part-1";
const FIRST_TOP = 1;
const SECOND_TOP = 3;

describe("shared polydata", () => {
  test("a geometry is parsed once for every viewer, and again once it changed", () => {
    const first = sharedPolydata(PART_ID, lightViewableAlongZ([0, FIRST_TOP]));

    expect(sharedPolydata(PART_ID, lightViewableAlongZ([0, FIRST_TOP]))).toBe(first);

    const changed = sharedPolydata(PART_ID, lightViewableAlongZ([0, SECOND_TOP]));

    expect(changed).not.toBe(first);
    expect(changed.getBounds()).toStrictEqual([0, 0, 0, 0, 0, SECOND_TOP]);
  });
});
