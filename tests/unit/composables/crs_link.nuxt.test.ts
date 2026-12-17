import { LAMBERT, item, mockCrsItems } from "@ogw_tests/unit/helpers/crs";
import { describe, expect, test, vi } from "vitest";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsLinkCandidates } from "@ogw_front/composables/crs_link";

vi.setConfig({ testTimeout: 10_000 });

describe("crs link candidates", () => {
  // Without 3D position there is no CRS to change: linking it would fail the whole request
  test("leaves out the wells without 3D position", () => {
    setupActivePinia();
    mockCrsItems([
      { ...item, data_id: "a", crs: LAMBERT },
      { ...item, data_id: "b", crs: LAMBERT },
      {
        ...item,
        data_id: "well",
        crs: LAMBERT,
        geode_object_type: "Well",
        default_crs: { name: "points", dimension: 1 },
      },
      {
        ...item,
        data_id: "wire",
        crs: LAMBERT,
        geode_object_type: "Wire",
        default_crs: { name: "trajectory", dimension: 3 },
      },
    ]);

    const candidates = useCrsLinkCandidates(() => ({ data_id: "a", crs: LAMBERT }));

    expect(candidates.value.map(({ data_id }) => data_id)).toStrictEqual(["b", "wire"]);
  });
});
