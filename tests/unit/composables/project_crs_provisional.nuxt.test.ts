// Third party imports
import { type MockInstance, beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { type BackRequest, LAMBERT, stubCrsStores } from "@ogw_tests/unit/helpers/crs";
import { dataItem, setItems, spyFeedback } from "@ogw_tests/unit/helpers/project_crs";
import type { DataItem } from "@ogw_front/stores/data";
import type { FeedbackAction } from "@ogw_front/stores/feedback";
import type { reloadObject } from "@ogw_front/utils/reload_object";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useProjectCrs } from "@ogw_front/composables/project_crs";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_front/utils/reload_object"), () => ({
  reloadObject: vi.fn<typeof reloadObject>().mockResolvedValue(undefined),
  viewersShowing: vi.fn<() => string[]>().mockReturnValue(["viewer_1"]),
}));

const UTM_30N = { authority: "EPSG", code: "32630", name: "WGS 84 / UTM zone 30N" };
const NZTM = { authority: "EPSG", code: "2193", name: "NZGD2000 / NZTM 2000" };
const { assign_geographic, convert_geographic } = back_schemas.opengeodeweb_back.crs;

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
    setBasemapOption(true);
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

  test("the other data are converted to the crs of the first one", async () => {
    await land([dataItem("b", "2", NZTM), dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a", "b"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "b", ...LAMBERT } }]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  test("data without crs take the crs brought by the first data, when their coordinates fit it", async () => {
    const { addSuccess, addWarning } = spyFeedback();
    request.mockResolvedValueOnce({ crs: LAMBERT, implausible: false });
    await land([dataItem("a", "1", LAMBERT), dataItem("c", "2")]);
    await useProjectCrs().harmonizeImportedCrs(["a", "c"], UTM_30N);

    expect(sent()).toStrictEqual([
      { schema: assign_geographic, params: { id: "c", only_plausible: true, ...LAMBERT } },
    ]);
    expect(addSuccess).toHaveBeenCalledExactlyOnceWith("EPSG:2154 assigned: c");
    expect(addWarning).not.toHaveBeenCalled();
  });

  test("data without crs whose coordinates miss the crs of the first data get a georeference warning", async () => {
    const { addSuccess, addWarning } = spyFeedback();
    request.mockResolvedValueOnce({ implausible: true });
    await land([dataItem("a", "1", LAMBERT), dataItem("c", "2")]);
    await useProjectCrs().harmonizeImportedCrs(["a", "c"], UTM_30N);

    expect(addSuccess).not.toHaveBeenCalled();
    expect(addWarning).toHaveBeenCalledExactlyOnceWith(
      "c: these coordinates do not match EPSG:2154. Georeference the data?",
      expect.objectContaining({ label: "Georeference" }),
    );
  });

  test("the data are converted to a crs picked by the user during the import", async () => {
    request.mockResolvedValueOnce({ crs: NZTM, bounds: BOUNDS });
    await useCrs().changeProjectCrs(NZTM);
    request.mockClear();
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "a", ...NZTM } }]);
  });

  test("the first data replaces the crs of another place chosen during the import", async () => {
    useCrsStore().setChosenArea(chosenArea());
    await land([dataItem("a", "1", LAMBERT), dataItem("b", "2", NZTM)]);
    await useProjectCrs().harmonizeImportedCrs(["a", "b"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "b", ...LAMBERT } }]);
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  test("the first data still replaces the crs of a place once the project is opened again", async () => {
    const crsStore = useCrsStore();
    const snapshot = crsStore.exportStores();
    crsStore.reset();
    crsStore.importStores(snapshot);
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([]);
    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
  });

  test("the project follows its first data once opened by an app without the basemap option", async () => {
    const crsStore = useCrsStore();
    const snapshot = crsStore.exportStores();
    crsStore.reset();
    setBasemapOption(false);
    crsStore.importStores(snapshot);
    const { projectCrs } = crsStore;
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], projectCrs);

    expect(sent()).toStrictEqual([]);
    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
  });

  test("a crs that was automatic in the previous project is a real one in the next", async () => {
    useCrsStore().reset();
    useCrsStore().projectCrs = UTM_30N;
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "a", ...UTM_30N } }]);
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

  // Without its area, only the pick tells that the CRS is a real one from then on
  test("the automatic crs then picked by the user is the one of the project", async () => {
    useCrsStore().chosenArea = undefined;
    await useCrs().changeProjectCrs(UTM_30N);
    await land([dataItem("a", "1", LAMBERT)]);
    await useProjectCrs().harmonizeImportedCrs(["a"], UTM_30N);

    expect(sent()).toStrictEqual([{ schema: convert_geographic, params: { id: "a", ...UTM_30N } }]);
  });
});
