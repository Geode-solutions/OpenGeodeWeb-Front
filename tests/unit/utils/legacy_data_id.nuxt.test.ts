import { describe, expect, test } from "vitest";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import { fromLegacyDataId } from "@ogw_front/utils/legacy_data_id";

interface NamedData extends DataIdentified {
  name: string;
}

const DATA_ID = "data-1";

// The back-end responses still name the data id `id`
describe("legacy data id", () => {
  test("a legacy row takes its id as data_id", () => {
    expect(fromLegacyDataId<NamedData>({ id: DATA_ID, name: "cube" })).toStrictEqual({
      data_id: DATA_ID,
      name: "cube",
    });
  });

  test("a row with a data_id is kept as it is", () => {
    const row = { data_id: DATA_ID, name: "cube" };

    expect(fromLegacyDataId(row)).toBe(row);
  });
});
