import { beforeEach, describe, expect, test, vi } from "vitest";
import { dataItem, setItems, spyFeedback } from "@ogw_tests/unit/helpers/project_crs";
import type { AssignResponse } from "@ogw_front/composables/crs_assign";
import { setupActivePinia } from "@ogw_tests/utils";
import type { useCrs } from "@ogw_front/composables/crs";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

vi.setConfig({ testTimeout: 10_000 });

const { assignCrs, convertCrs } = vi.hoisted(() => ({
  assignCrs: vi.fn<(item: unknown, crs: unknown, options?: unknown) => Promise<AssignResponse>>(),
  convertCrs: vi.fn<(item: unknown, crs: unknown, options?: unknown) => Promise<void>>(),
}));

vi.mock(import("@ogw_front/composables/crs"), () => ({
  // oxlint-disable-next-line no-unsafe-type-assertion -- only these are used by useProjectCrs.
  useCrs: (() => ({ assignCrs, convertCrs })) as unknown as typeof useCrs,
}));

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const UTM = { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" };

describe("useProjectCrs composable wires and wells", () => {
  beforeEach(() => {
    setupActivePinia();
    convertCrs.mockReset().mockResolvedValue(undefined);
    assignCrs.mockReset().mockResolvedValue({ crs: LAMBERT, implausible: false });
  });

  test("imported wires and wells follow the project crs, except those without 3D position", async () => {
    const { addWarning } = spyFeedback();
    setItems([
      dataItem("a", "1", LAMBERT),
      { ...dataItem("well", "2"), geode_object_type: "Well" },
      {
        ...dataItem("wire", "3", UTM),
        geode_object_type: "Wire",
        default_crs: { name: "trajectory", dimension: 3 },
      },
      dataItem("b", "4"),
    ]);
    await useProjectCrs().harmonizeImportedCrs(["well", "wire", "b"]);

    expect(convertCrs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ data_id: "wire" }),
      LAMBERT,
      { focus: false },
    );
    expect(assignCrs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ data_id: "b" }),
      LAMBERT,
      { linkedItems: [], onlyPlausible: true },
    );
    expect(addWarning).not.toHaveBeenCalled();
  });
});
