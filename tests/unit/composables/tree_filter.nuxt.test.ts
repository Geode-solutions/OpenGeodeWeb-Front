// Third party imports
import { describe, expect, test } from "vitest";

// Local imports
import {
  FIRST_ID,
  SECOND_ID,
  SHARED_GEODE_ID,
  type TestItem,
  buildItems,
  firstGroupChildIds,
} from "@ogw_tests/unit/helpers/tree_filter";
import { useTreeFilter } from "@ogw_front/composables/tree_filter";

const PREFIX_LENGTH = 13;

describe("useTreeFilter geode_id", () => {
  test("a full geode_id returns every data sharing it", () => {
    const { search, processedItems } = useTreeFilter(buildItems());
    search.value = SHARED_GEODE_ID;

    expect(
      firstGroupChildIds(processedItems.value).toSorted((left, right) => left.localeCompare(right)),
    ).toStrictEqual([FIRST_ID, SECOND_ID]);
  });

  test("a geode_id prefix filters like title and id", () => {
    const { search, processedItems } = useTreeFilter(buildItems());
    search.value = SHARED_GEODE_ID.slice(0, PREFIX_LENGTH);

    expect(firstGroupChildIds(processedItems.value)).toHaveLength(2);
  });

  test("a group whose title matches but no child does is hidden", () => {
    const { search, processedItems } = useTreeFilter(buildItems());
    search.value = "BRep";

    expect(processedItems.value).toHaveLength(0);
  });

  test("sort by id orders objects by geode_id", () => {
    const items: TestItem[] = [
      {
        id: "BRep",
        title: "BRep",
        children: [
          { id: FIRST_ID, title: "first", geode_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb" },
          { id: SECOND_ID, title: "second", geode_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" },
        ],
      },
    ];
    const { sortType, processedItems } = useTreeFilter(items, { recursiveSort: true });
    sortType.value = "id";

    expect(firstGroupChildIds(processedItems.value)).toStrictEqual([SECOND_ID, FIRST_ID]);
  });
});
