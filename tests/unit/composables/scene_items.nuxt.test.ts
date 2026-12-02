// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import { sceneItems } from "@ogw_front/composables/scene_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useScenesStore } from "@ogw_front/stores/scenes";

const TIMEOUT = 5000;
const ITEMS = [{ data_id: "a" }, { data_id: "b" }, { data_id: "c" }];

describe("scene items", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test(
    "keeps the items of its scene only",
    () => {
      useScenesStore().contents = { viewer_1: ["a", "c"], viewer_2: ["b"] };

      expect(sceneItems("viewer_1", ITEMS)).toStrictEqual([ITEMS[0], ITEMS[2]]);
      expect(sceneItems("viewer_2", ITEMS)).toStrictEqual([ITEMS[1]]);
      expect(sceneItems("viewer_3", ITEMS)).toStrictEqual([]);
    },
    TIMEOUT,
  );
});
