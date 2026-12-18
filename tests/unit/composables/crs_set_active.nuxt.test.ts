import {
  type BackRequest,
  type CrsStubs,
  LAMBERT,
  item,
  stubCrsStores,
} from "@ogw_tests/unit/helpers/crs";
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { reloadObject, type viewersShowing } from "@ogw_front/utils/reload_object";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

// Hoisted with vi.mock, so the reloadObject mock can record its call order
const { calls } = vi.hoisted(() => ({ calls: [] as string[] }));

vi.mock(import("@ogw_internal/stores/data/model/light_viewables"), () => ({
  clearComponentLightViewables: vi.fn<() => Promise<void>>().mockResolvedValue(),
  getComponentLightViewables: vi.fn<() => Promise<Record<string, string>>>().mockResolvedValue({}),
  setComponentLightViewables: vi.fn<() => Promise<void>>().mockResolvedValue(),
}));

vi.mock(import("@ogw_internal/stores/data/light_viewable"), () => ({
  getLightViewable: vi.fn<() => Promise<undefined>>().mockResolvedValue(undefined),
  setLightViewable: vi.fn<() => Promise<void>>().mockResolvedValue(),
}));

vi.mock(import("@ogw_front/utils/reload_object"), () => ({
  reloadObject: vi.fn<typeof reloadObject>().mockImplementation(async () => {
    calls.push("reload");
    await Promise.resolve();
  }),
  viewersShowing: vi.fn<typeof viewersShowing>().mockReturnValue(["viewer_1"]),
}));

const well: DataItem = { ...item, name: "Well", geode_object_type: "Well" };
const LAMBERT_DEFAULT = { name: "EPSG:2154", dimension: 3 };
const MEASURED_DEPTHS = { name: "points", dimension: 1 };
const TRAJECTORY = { name: "position_3D", dimension: 3 };

describe("useCrs setActiveCrs", () => {
  let request: CrsStubs["request"] = vi.fn<BackRequest>();

  beforeEach(() => {
    setupActivePinia();
    ({ request } = stubCrsStores(calls));
    vi.mocked(reloadObject).mockClear();
    vi.spyOn(useViewerStore(), "request").mockResolvedValue({});
    vi.spyOn(useHybridViewerStore("viewer_1"), "addItem").mockResolvedValue();
    vi.spyOn(useHybridViewerStore("viewer_1"), "remoteRender").mockResolvedValue();
  });

  test("any dimension is shown without reloading the data", async () => {
    // The default CRS keeps its rule: the data can still be georeferenced
    request.mockResolvedValue({ default_crs: TRAJECTORY });
    const setProjectCrs = vi.spyOn(useCrsStore(), "setProjectCrs");

    await useCrs().setActiveCrs(well.data_id, 1, "points");

    expect(request.mock.calls.map(([call]) => call.params)).toStrictEqual([
      { id: "item-1", dimension: 1, crs_name: "points" },
    ]);
    expect(vi.mocked(useDataStore().updateItem).mock.calls).toStrictEqual([
      ["item-1", { default_crs: TRAJECTORY }],
      ["item-1", { displayed_crs: MEASURED_DEPTHS }],
    ]);
    expect(vi.mocked(useViewerStore().request).mock.calls[0]?.[0]).toMatchObject({
      schema: viewer_schemas.opengeodeweb_viewer.generic.display_crs,
      params: { id: "item-1", dimension: 1, crs_name: "points" },
    });
    // The local actor follows, the data is not read again
    expect(useHybridViewerStore("viewer_1").addItem).toHaveBeenCalledWith("item-1");
    // A mismatch with the project is allowed: nothing is converted, the project keeps its crs
    expect([vi.mocked(reloadObject).mock.calls, setProjectCrs.mock.calls]).toStrictEqual([[], []]);
  });

  // The viewables name the arrays of the CRSs beside the points after them, which assigning renames
  test("a data whose CRS beside its points is assigned is reloaded", async () => {
    request.mockResolvedValue({
      binary_light_viewable: "light",
      crs: LAMBERT,
      default_crs: LAMBERT_DEFAULT,
    });
    const updateItem = vi.spyOn(useDataStore(), "updateItem");

    await useCrs().assignCrs(well, LAMBERT);

    // Shown in the georeferenced CRS again
    expect(updateItem).toHaveBeenCalledWith(well.data_id, {
      default_crs: LAMBERT_DEFAULT,
      displayed_crs: undefined,
    });
    expect(reloadObject).toHaveBeenCalledExactlyOnceWith(well.data_id, { rebuildActor: true });
    expect(updateItem).toHaveBeenLastCalledWith(well.data_id, { crs: LAMBERT });
  });
});
