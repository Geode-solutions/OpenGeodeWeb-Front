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
const LOCAL_DEFAULT = { name: "position_3D", dimension: 3 };

describe("useCrs setActiveCrs", () => {
  let request: CrsStubs["request"] = vi.fn<BackRequest>();

  beforeEach(() => {
    setupActivePinia();
    ({ request } = stubCrsStores(calls));
    vi.mocked(reloadObject).mockClear();
  });

  test("activating the displayed crs reloads the data in it", async () => {
    request.mockResolvedValue({
      binary_light_viewable: "light",
      crs: LAMBERT,
      default_crs: LAMBERT_DEFAULT,
    });
    const setProjectCrs = vi.spyOn(useCrsStore(), "setProjectCrs");

    await useCrs().setActiveCrs(well.data_id, 3, "EPSG:2154");

    expect(request.mock.calls.map(([call]) => call.params)).toStrictEqual([
      { id: "item-1", dimension: 3, crs_name: "EPSG:2154" },
    ]);
    expect(vi.mocked(useDataStore().updateItem).mock.calls).toStrictEqual([
      ["item-1", { default_crs: LAMBERT_DEFAULT }],
      ["item-1", { crs: LAMBERT }],
    ]);
    // The registration reads the default crs to display: stored before the reload
    expect(calls.indexOf("update")).toBeLessThan(calls.indexOf("reload"));
    expect(reloadObject).toHaveBeenCalledWith("item-1", { rebuildActor: true });
    // A mismatch with the project is allowed: nothing is converted (one request), the project keeps its crs
    expect(setProjectCrs).not.toHaveBeenCalled();
  });

  test("activating a native crs only stores the default one", async () => {
    request.mockResolvedValue({ default_crs: LOCAL_DEFAULT });

    await useCrs().setActiveCrs(well.data_id, 1, "points");

    expect(reloadObject).not.toHaveBeenCalled();
    expect(vi.mocked(useDataStore().updateItem).mock.calls).toStrictEqual([
      ["item-1", { default_crs: LOCAL_DEFAULT }],
    ]);
  });

  // The viewables of a well name its points after the crs, which assigning renames
  test("an assigned well is reloaded in the renamed crs", async () => {
    request.mockResolvedValue({
      binary_light_viewable: "light",
      crs: LAMBERT,
      default_crs: LAMBERT_DEFAULT,
    });
    const updateItem = vi.spyOn(useDataStore(), "updateItem");

    await useCrs().assignCrs(well, LAMBERT);

    expect(updateItem).toHaveBeenCalledWith(well.data_id, { default_crs: LAMBERT_DEFAULT });
    expect(reloadObject).toHaveBeenCalledExactlyOnceWith(well.data_id, { rebuildActor: true });
    expect(updateItem).toHaveBeenLastCalledWith(well.data_id, { crs: LAMBERT });
  });
});
