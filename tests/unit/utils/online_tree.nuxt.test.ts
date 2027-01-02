import { ONLINE_GROUP_ID, TOPOGRAPHY_ID, isOnlineId } from "@ogw_front/utils/online_tree";
import { describe, expect, test } from "vitest";

const TIMEOUT = 1000;

describe("online data tree", () => {
  test(
    "its own rows are never data rows",
    () => {
      expect(isOnlineId(ONLINE_GROUP_ID)).toBe(true);
      expect(isOnlineId(TOPOGRAPHY_ID)).toBe(true);
      expect(isOnlineId("a")).toBe(false);
      expect(isOnlineId("basemap")).toBe(false);
    },
    TIMEOUT,
  );
});
