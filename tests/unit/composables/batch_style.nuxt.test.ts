// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import { batchStyleIn, styleAction, styledIds } from "@ogw_tests/unit/helpers/batch_style";
import { applyRangesPerData } from "@ogw_front/composables/batch_style";
import { setupActivePinia } from "@ogw_tests/utils";

const GROUP_IDS = ["surface_1", "surface_2", "surface_3"];
const FIRST_MAXIMUM = 10;
const SECOND_MINIMUM = 100;
const SECOND_MAXIMUM = 200;
const FIRST_RANGE: [number, number] = [0, FIRST_MAXIMUM];
const SECOND_RANGE: [number, number] = [SECOND_MINIMUM, SECOND_MAXIMUM];

describe("batch style composable", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("applies the action to every data of the group", async () => {
    const { applyBatchStyle } = batchStyleIn(GROUP_IDS);
    const action = styleAction();

    await applyBatchStyle("surface_1", action);

    expect(styledIds(action)).toStrictEqual(GROUP_IDS);
  });

  test("applies the action only to the given data outside of a group", async () => {
    const { applyBatchStyle } = batchStyleIn([]);
    const action = styleAction();

    await applyBatchStyle("surface_1", action);

    expect(styledIds(action)).toStrictEqual(["surface_1"]);
  });

  test("ignores the group when the styled data is not part of it", async () => {
    const { applyBatchStyle } = batchStyleIn(GROUP_IDS);
    const action = styleAction();

    await applyBatchStyle("other_data", action);

    expect(styledIds(action)).toStrictEqual(["other_data"]);
  });

  test("applies each data its own range", async () => {
    const ranges = new Map([
      ["surface_1", FIRST_RANGE],
      ["surface_2", SECOND_RANGE],
    ]);
    const rangePerData: Record<string, [number, number]> = {};

    await applyRangesPerData(ranges, (targetId, minimum, maximum) => {
      rangePerData[targetId] = [minimum, maximum];
    });

    expect(rangePerData).toStrictEqual({ surface_1: FIRST_RANGE, surface_2: SECOND_RANGE });
  });
});
