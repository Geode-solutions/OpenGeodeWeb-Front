import {
  type BackRequest,
  type CrsStubs,
  type FocusCamera,
  LAMBERT,
  UTM,
  item,
  mockCrsItems,
  projectItems,
  stubCrsStores,
} from "@ogw_tests/unit/helpers/crs";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { ignorePendingChoice } from "@ogw_front/composables/choose_location";
import type { reloadObject } from "@ogw_front/utils/reload_object";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.setConfig({ testTimeout: 10_000 });

// Hoisted with vi.mock, so the reloadObject mock can record its call order
const { calls } = vi.hoisted(() => ({ calls: [] as string[] }));

vi.mock(import("@ogw_front/utils/reload_object"), () => ({
  reloadObject: vi.fn<typeof reloadObject>().mockImplementation(async () => {
    calls.push("reload");
    await Promise.resolve();
  }),
  viewersShowing: vi.fn<() => string[]>().mockReturnValue(["viewer_1"]),
}));

describe("useCrs composable project", () => {
  let request: CrsStubs["request"] = vi.fn<BackRequest>();
  let focusCameraOnObject: CrsStubs["focusCameraOnObject"] = vi.fn<FocusCamera>();

  beforeEach(() => {
    setupActivePinia();
    ({ request, focusCameraOnObject } = stubCrsStores(calls));
  });

  test("changeProjectCrs converts the georeferenced data, the data without crs keep none", async () => {
    mockCrsItems(projectItems());
    request.mockResolvedValueOnce({ binary_light_viewable: "light", crs: UTM });
    await useCrs().changeProjectCrs(UTM);

    expect(request.mock.calls.map(([call]) => call.params)).toStrictEqual([
      { id: "a", linked_ids: ["c"], ...UTM },
    ]);
    expect(useDataStore().updateItem).not.toHaveBeenCalledWith("local1", expect.anything());
    // The camera stays where it is: every data moves
    expect(focusCameraOnObject).not.toHaveBeenCalled();
    expect(useCrsStore().projectCrs).toStrictEqual(UTM);
  });

  test("changeProjectCrs converts the wells too", async () => {
    const well = { ...item, data_id: "well", crs: LAMBERT, geode_object_type: "Well" as const };
    mockCrsItems([...projectItems(), well]);
    await useCrs().changeProjectCrs(UTM);

    expect(request.mock.calls.map(([call]) => call.params)).toStrictEqual([
      { id: "a", linked_ids: ["c", "well"], ...UTM },
    ]);
  });

  test("changeProjectCrs only changes the project crs when no data has to move", async () => {
    mockCrsItems(projectItems().filter((projectItem) => projectItem.data_id === "b"));
    await useCrs().changeProjectCrs(UTM);

    expect(request).not.toHaveBeenCalled();
    expect(useCrsStore().projectCrs).toStrictEqual(UTM);
  });

  test("changeProjectCrs keeps the project crs when the back refuses the conversion", async () => {
    mockCrsItems(projectItems());
    request.mockRejectedValueOnce(new Error("Coordinates cannot be converted to EPSG:32631"));
    useCrsStore().setProjectCrs(LAMBERT);

    await expect(useCrs().changeProjectCrs(UTM)).rejects.toThrow("EPSG:32631");
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });

  // The viewer is emptied before the data are: the old ones still answer
  test.each([
    { place: "without a chosen place", area: undefined },
    { place: "with a chosen place", area: chosenArea() },
  ])("changeProjectCrs gives way to a project reset meanwhile, $place", async ({ area }) => {
    mockCrsItems(projectItems());
    const crsStore = useCrsStore();
    crsStore.setProjectCrs(LAMBERT);
    crsStore.chosenArea = area;
    const converted = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(converted.promise);
    const changed = useCrs().changeProjectCrs(UTM);
    ignorePendingChoice();
    converted.resolve({ binary_light_viewable: "light", crs: UTM });

    await expect(changed).resolves.toBe(false);
    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
    expect(crsStore.chosenArea).toStrictEqual(area);
  });

  test("followProject converts the data out of the project crs, in one request", async () => {
    mockCrsItems([]);
    useCrsStore().setProjectCrs(LAMBERT);
    await useCrs().followProject([
      { data_id: "a", name: "A", crs: UTM },
      { data_id: "b", name: "B", crs: LAMBERT },
      { data_id: "c", name: "C", crs: UTM },
    ]);

    expect(request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ params: { id: "a", linked_ids: ["c"], ...LAMBERT } }),
    );
  });

  test("followProject does nothing without project crs", async () => {
    mockCrsItems([]);
    await useCrs().followProject([{ data_id: "a", name: "A", crs: UTM }]);

    expect(request).not.toHaveBeenCalled();
  });

  test("followProject warns with an edit action when the conversion is refused", async () => {
    mockCrsItems([]);
    useCrsStore().setProjectCrs(LAMBERT);
    request.mockRejectedValueOnce(new Error("Coordinates cannot be converted to EPSG:2154"));
    const warning = vi.spyOn(useFeedbackStore(), "add_warning");
    await useCrs().followProject([{ data_id: "a", name: "A", crs: UTM }]);

    expect(warning).toHaveBeenCalledExactlyOnceWith(
      "Cannot convert A to EPSG:2154. Check its CRS (Assign) or georeference it.",
      expect.objectContaining({ label: "Edit CRS" }),
    );
  });

  // The project may have followed the assigned data already: the reference is taken before
  test("followProject converts to the given project crs and restores it on refusal", async () => {
    mockCrsItems([]);
    useCrsStore().setProjectCrs(UTM);
    request.mockRejectedValueOnce(new Error("Coordinates cannot be converted to EPSG:2154"));
    await useCrs().followProject([{ data_id: "a", name: "A", crs: UTM }], LAMBERT);

    expect(request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ params: { id: "a", ...LAMBERT } }),
    );
    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
  });
});
