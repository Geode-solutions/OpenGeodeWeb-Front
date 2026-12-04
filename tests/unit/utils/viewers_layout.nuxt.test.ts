import {
  bridgesBetweenColumns,
  bridgesBetweenRows,
  cellStyle,
} from "@ogw_front/utils/viewers_layout";
import { describe, expect, test, vi } from "vitest";

const IDS = ["viewer_1", "viewer_2", "viewer_3", "viewer_4"];
const HALF = 0.5;
const HALF_PERCENT = 50;
const FRACTION = 0.4;

vi.setConfig({ testTimeout: 10_000 });

describe("viewers layout", () => {
  describe("bridges", () => {
    test("two viewers side by side have one bridge on the column separator", () => {
      expect(bridgesBetweenColumns(IDS.slice(0, 2), HALF)).toStrictEqual([
        { key: "viewer_1-viewer_2", viewerIds: ["viewer_1", "viewer_2"], position: HALF_PERCENT },
      ]);
      expect(bridgesBetweenRows(IDS.slice(0, 2), HALF)).toStrictEqual([]);
    });

    test("three viewers: the bottom one neighbours both top ones", () => {
      const ids = IDS.slice(0, 3);

      expect(bridgesBetweenColumns(ids, HALF)).toHaveLength(1);
      expect(bridgesBetweenRows(ids, FRACTION)).toStrictEqual([
        { key: "viewer_1-viewer_3", viewerIds: ["viewer_1", "viewer_3"], position: 20 },
        { key: "viewer_2-viewer_3", viewerIds: ["viewer_2", "viewer_3"], position: 70 },
      ]);
    });

    test("four viewers: the column separator has one bridge per row", () => {
      expect(bridgesBetweenColumns(IDS, FRACTION)).toStrictEqual([
        { key: "viewer_1-viewer_2", viewerIds: ["viewer_1", "viewer_2"], position: 20 },
        { key: "viewer_3-viewer_4", viewerIds: ["viewer_3", "viewer_4"], position: 70 },
      ]);
      expect(bridgesBetweenRows(IDS, FRACTION).map((bridge) => bridge.key)).toStrictEqual([
        "viewer_1-viewer_3",
        "viewer_2-viewer_4",
      ]);
    });

    test("a single viewer has no bridge", () => {
      expect(bridgesBetweenColumns(IDS.slice(0, 1), HALF)).toStrictEqual([]);
    });
  });

  describe("cell style", () => {
    test("viewers fill the grid cells row by row, around the separators", () => {
      expect(cellStyle(0, 4)).toStrictEqual({ gridColumn: "1", gridRow: "1" });
      expect(cellStyle(1, 4)).toStrictEqual({ gridColumn: "3", gridRow: "1" });
      expect(cellStyle(2, 4)).toStrictEqual({ gridColumn: "1", gridRow: "3" });
      expect(cellStyle(3, 4)).toStrictEqual({ gridColumn: "3", gridRow: "3" });
    });

    test("the third viewer takes the whole bottom row", () => {
      expect(cellStyle(2, 3)).toStrictEqual({ gridColumn: "1 / 4", gridRow: "3" });
    });

    test("a single viewer is not stretched", () => {
      expect(cellStyle(0, 1)).toStrictEqual({ gridColumn: "1", gridRow: "1" });
    });
  });
});
