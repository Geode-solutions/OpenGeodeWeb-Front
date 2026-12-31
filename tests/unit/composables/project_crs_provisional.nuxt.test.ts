// Third party imports
import { type MockInstance, beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { type BackRequest, LAMBERT, stubCrsStores } from "@ogw_tests/unit/helpers/crs";
import { dataItem, setItems, spyFeedback } from "@ogw_tests/unit/helpers/project_crs";
import type { DataItem } from "@ogw_front/stores/data";
import type { FeedbackAction } from "@ogw_front/stores/feedback";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import type { reloadObject } from "@ogw_front/utils/reload_object";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/utils/reload_object"), () => ({
  reloadObject: vi.fn<typeof reloadObject>().mockResolvedValue(undefined),
  viewersShowing: vi.fn<() => string[]>().mockReturnValue(["viewer_1"]),
}));

const UTM_30N = { authority: "EPSG", code: "32630", name: "WGS 84 / UTM zone 30N" };
const NZTM = { authority: "EPSG", code: "2193", name: "NZGD2000 / NZTM 2000" };
const { convert_geographic } = back_schemas.opengeodeweb_back.crs;

// The data landed: the project follows them, before the harmonization
async function land(items: DataItem[]): Promise<void> {
  setDataItems(items);
  setItems(items);
  await nextTick();
}

describe("useProjectCrs with the automatic crs of a chosen area", () => {
  let request: MockInstance<BackRequest> = vi.fn<BackRequest>();

  function sent(): { schema: unknown; params: unknown }[] {
    return request.mock.calls.map(([{ schema, params }]) => ({ schema, params }));
  }

  beforeEach(() => {
    setupActivePinia();
    ({ request } = stubCrsStores([]));
    setDataItems([]);
    useCrsStore().setChosenArea({ ...chosenArea(), crs: UTM_30N });
  });

  test("the first data keeps its crs, which becomes the one of the project", async () => {
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  test("the first data also keeps its crs next to older data without crs", async () => {
    await land([dataItem("local", "1"), dataItem("a", "2", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  // Lambert-93 coordinates may also be plausible in the automatic zone
  test("data without crs are not assigned the automatic crs: a warning asks for theirs", async () => {
    const { addWarning } = spyFeedback();
    const captured: { action?: FeedbackAction } = {};
    addWarning.mockImplementation((_description, action) => {
      captured.action = action;
    });
    const requestCrsEdit = vi.spyOn(useCrsStore(), "requestCrsEdit");
    await land([dataItem("a", "1")]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([]);
    expect(useCrsStore().isCrsProvisional).toBe(true);
    expect(addWarning).toHaveBeenCalledExactlyOnceWith(
      "No CRS: a",
      expect.objectContaining({ label: "Edit CRS" }),
    );

    captured.action?.onClick();

    expect(requestCrsEdit).toHaveBeenCalledExactlyOnceWith("a");
  });

  test("a data with 1D crs only is not warned about", async () => {
    const { addWarning } = spyFeedback();
    await land([{ ...dataItem("well", "1"), default_crs: { name: "points", dimension: 1 } }]);
    await useProjectCrs().harmonizeImportedCrs(["well"], UTM_30N);

    expect(addWarning).not.toHaveBeenCalled();
  });

  test("the other data are converted to the crs of the first one, without crs left as they are", async () => {
    const { addWarning } = spyFeedback();
    await land([dataItem("b", "2", NZTM), dataItem("a", "1", LAMBERT), dataItem("c", "3")]);
    await useProjectCrs().harmonizeImportedCrs(["a", "b", "c"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "b", ...LAMBERT } }]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
    expect(addWarning).toHaveBeenCalledExactlyOnceWith(
      "No CRS, project in EPSG:2154: c",
      expect.objectContaining({ label: "Edit CRS" }),
    );
  });

  // Each file created by a tool is its own import: both were started with the automatic crs
  test("imports made at the same time agree on the crs of the first data", async () => {
    await land([dataItem("a", "1", LAMBERT), dataItem("b", "2", UTM_30N)]);
    const { harmonizeImportedCrs } = useProjectCrs();
    await Promise.all([harmonizeImportedCrs(["a"], UTM_30N), harmonizeImportedCrs(["b"], UTM_30N)]);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "b", ...LAMBERT } }]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  test("a data already created in the automatic crs makes it the one of the project", async () => {
    await land([dataItem("point", "1", UTM_30N)]);

    expect(useCrsStore().isCrsProvisional).toBe(false);

    await land([dataItem("point", "1", UTM_30N), dataItem("a", "2", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "a", ...UTM_30N } }]);
    expect(useCrsStore().projectCrs).toStrictEqual(UTM_30N);
  });

  test("the same crs picked by the user is the one of the project", async () => {
    useCrsStore().setChosenArea({ ...chosenArea(false), crs: UTM_30N });
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "a", ...UTM_30N } }]);
  });
});
