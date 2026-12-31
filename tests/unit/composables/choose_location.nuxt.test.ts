// Third party imports
import { type MockInstance, beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { AREA, BOUNDS, LAMBERT_BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { LAMBERT, UTM, projectItems } from "@ogw_tests/unit/helpers/crs";
import { focusCameraOnMap } from "@ogw_internal/stores/hybrid_viewer/camera_map";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useChooseLocation } from "@ogw_front/composables/choose_location";
import { useCrs } from "@ogw_front/composables/crs";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_internal/stores/hybrid_viewer/camera_map"), () => ({
  focusCameraOnMap: vi.fn<typeof focusCameraOnMap>(),
}));

type BackRequest = ReturnType<typeof useBackStore>["request"];

const BAD_REQUEST = 400;
const UNAVAILABLE = 503;
const MERCATOR = { authority: "EPSG", code: "3857", name: "WGS 84 / Pseudo-Mercator" };
const schema = back_schemas.opengeodeweb_back.crs.area;

// What ofetch throws when the back answers with an error status
function refusal(status: number): Error {
  return Object.assign(new Error("Refused"), { response: { status } });
}

function answerLambert({ resolve }: PromiseWithResolvers<unknown>): void {
  resolve({ crs: LAMBERT, bounds: LAMBERT_BOUNDS });
}

function refuseLambert({ reject }: PromiseWithResolvers<unknown>): void {
  reject(refusal(BAD_REQUEST));
}

describe("choose location", () => {
  let request: MockInstance<BackRequest> = vi.fn<BackRequest>();

  beforeEach(() => {
    setupActivePinia();
    setBasemapOption(true);
    setDataItems([]);
    useViewersStore().$patch({
      viewers: [
        { id: "viewer_1", name: "Viewer 1", view_id: "view_1" },
        { id: "viewer_2", name: "Viewer 2", view_id: "view_2" },
      ],
    });
    request = vi.spyOn(useBackStore(), "request").mockResolvedValue({ crs: UTM, bounds: BOUNDS });
    vi.mocked(focusCameraOnMap).mockClear();
  });

  test("asks the crs of the area once, keeps it and frames it in every viewer", async () => {
    await useChooseLocation().chooseLocation(AREA);

    expect(request.mock.calls.map(([call]) => call)).toStrictEqual([
      { schema, params: { area: AREA } },
    ]);
    expect(useCrsStore().chosenArea).toStrictEqual(chosenArea());
    expect(vi.mocked(focusCameraOnMap).mock.calls).toStrictEqual([
      ["viewer_1", BOUNDS],
      ["viewer_2", BOUNDS],
    ]);
  });

  test("changes nothing when the request fails", async () => {
    request.mockRejectedValueOnce(new Error("back disconnected"));

    await expect(useChooseLocation().chooseLocation(AREA)).rejects.toThrow("back disconnected");
    expect(useCrsStore().chosenArea).toBeUndefined();
    expect(useCrsStore().projectCrs).toBeUndefined();
    expect(focusCameraOnMap).not.toHaveBeenCalled();
  });

  test("ignores the answer of a place chosen before another one", async () => {
    const late = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(late.promise);
    const { chooseLocation } = useChooseLocation();
    const first = chooseLocation({ west: -5, south: 40, east: -4, north: 41 });
    await chooseLocation(AREA);
    late.resolve({ crs: LAMBERT, bounds: LAMBERT_BOUNDS });
    await first;

    expect(useCrsStore().chosenArea).toStrictEqual(chosenArea());
    expect(useCrsStore().projectCrs).toStrictEqual(UTM);
    expect(focusCameraOnMap).not.toHaveBeenCalledWith(expect.anything(), LAMBERT_BOUNDS);
  });

  test("ignores the answer of a place once a data has a crs", async () => {
    const crsStore = useCrsStore();
    const late = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(late.promise);
    const chosen = useChooseLocation().chooseLocation(AREA);
    setDataItems(projectItems().filter(({ data_id }) => data_id === "a"));
    await nextTick();
    late.resolve({ crs: UTM, bounds: BOUNDS });
    await chosen;

    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
    expect(crsStore.chosenArea).toBeUndefined();
    expect(focusCameraOnMap).not.toHaveBeenCalled();
  });

  test("ignores the answer of a place once the user picked a crs", async () => {
    const late = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(late.promise);
    const chosen = useChooseLocation().chooseLocation(AREA);
    await useCrs().changeProjectCrs(LAMBERT);
    late.resolve({ crs: UTM, bounds: BOUNDS });
    await chosen;

    expect(useCrsStore().projectCrs).toStrictEqual(LAMBERT);
    expect(useCrsStore().chosenArea).toBeUndefined();
  });

  test.for<[string, typeof answerLambert]>([
    ["answered", answerLambert],
    ["refused", refuseLambert],
  ])(
    "a crs picked before another place is chosen does not replace it, once %s",
    async ([, settle]) => {
      const crsStore = useCrsStore();
      crsStore.setChosenArea(chosenArea());
      const late = Promise.withResolvers<unknown>();
      request.mockReturnValueOnce(late.promise);
      const changed = useCrs().changeProjectCrs(LAMBERT);
      await useChooseLocation().chooseLocation(AREA);
      settle(late);

      await expect(changed).resolves.toBe(false);
      expect(crsStore.chosenArea).toStrictEqual(chosenArea());
      expect(crsStore.projectCrs).toStrictEqual(UTM);
    },
  );

  test("changeProjectCrs moves the area to the crs picked by the user", async () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    request.mockResolvedValueOnce({ crs: LAMBERT, bounds: LAMBERT_BOUNDS });
    await useCrs().changeProjectCrs(LAMBERT);

    expect(request.mock.calls.map(([call]) => call)).toStrictEqual([
      { schema, params: { area: AREA, crs: LAMBERT } },
    ]);
    expect(crsStore.chosenArea).toStrictEqual({
      area: AREA,
      crs: LAMBERT,
      bounds: LAMBERT_BOUNDS,
      automatic: false,
    });
    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
    expect(vi.mocked(focusCameraOnMap).mock.calls).toStrictEqual([
      ["viewer_1", LAMBERT_BOUNDS],
      ["viewer_2", LAMBERT_BOUNDS],
    ]);
  });

  test("changeProjectCrs does not ask for the area under georeferenced data", async () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    setDataItems(projectItems().filter(({ data_id }) => data_id === "b"));
    await useCrs().changeProjectCrs(UTM);

    expect(request).not.toHaveBeenCalled();

    // Its CRS is now the choice of the user, even once the data is removed
    setDataItems([]);

    expect(crsStore.isCrsProvisional).toBe(false);
  });

  test("changeProjectCrs forgets an area the crs cannot represent, without an error", async () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    request.mockRejectedValueOnce(refusal(BAD_REQUEST));
    await useCrs().changeProjectCrs(MERCATOR);

    // Without this option, the back store shows the error
    expect(request).toHaveBeenCalledWith(expect.anything(), { skip_feedback_error: true });
    expect(useFeedbackStore().feedbacks).toStrictEqual([]);
    expect(crsStore.projectCrs).toStrictEqual(MERCATOR);
    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.mapArea).toBeUndefined();
  });

  test("changeProjectCrs keeps the area and shows the error when the back is down", async () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    request.mockRejectedValueOnce(refusal(UNAVAILABLE));

    await expect(useCrs().changeProjectCrs(LAMBERT)).rejects.toThrow("Refused");
    expect(useFeedbackStore().feedbacks).toHaveLength(1);
    expect(crsStore.projectCrs).toStrictEqual(UTM);
    expect(crsStore.chosenArea).toStrictEqual(chosenArea());
  });
});
