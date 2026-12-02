// Third party imports
import { beforeEach, describe, expect, test } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

// Local imports
import { viewerItems } from "@ogw_front/composables/viewer_items";

const TIMEOUT = 5000;
const ITEMS = [{ data_id: "a" }, { data_id: "b" }, { data_id: "c" }];

describe("viewer items", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test(
    "keeps the items of its viewer only",
    () => {
      useViewersStore().contents = { viewer_1: ["a", "c"], viewer_2: ["b"] };

      expect(viewerItems("viewer_1", ITEMS)).toStrictEqual([ITEMS[0], ITEMS[2]]);
      expect(viewerItems("viewer_2", ITEMS)).toStrictEqual([ITEMS[1]]);
      expect(viewerItems("viewer_3", ITEMS)).toStrictEqual([]);
    },
    TIMEOUT,
  );
});
