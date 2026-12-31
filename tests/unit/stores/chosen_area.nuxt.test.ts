// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { INSIDE, OUTSIDE, chosenArea, showPoint } from "@ogw_tests/unit/helpers/chosen_area";
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });

describe("crs store chosen area", () => {
  beforeEach(() => {
    setupActivePinia();
    setBasemapOption(true);
    setDataItems([]);
  });

  test("sets the project crs, provisionally", () => {
    const crsStore = useCrsStore();

    expect(crsStore.isCrsProvisional).toBe(false);

    crsStore.setChosenArea(chosenArea());

    expect(crsStore.chosenArea).toStrictEqual(chosenArea());
    expect(crsStore.projectCrs).toStrictEqual(UTM);
    expect(crsStore.isCrsProvisional).toBe(true);
  });

  test("a crs picked by the user is not provisional", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea(false));

    expect(crsStore.isCrsProvisional).toBe(false);
  });

  test("the crs is no longer provisional once the project has another one", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    crsStore.setProjectCrs(LAMBERT);

    expect(crsStore.isCrsProvisional).toBe(false);
  });

  test("the crs is no longer provisional once a data has a crs", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    setDataItems([{ data_id: "local", created_at: "1" }]);

    expect(crsStore.isCrsProvisional).toBe(true);

    setDataItems([{ data_id: "a", created_at: "1", crs: UTM }]);

    expect(crsStore.isCrsProvisional).toBe(false);
  });

  test("the map shows the area until a data of the project crs lies out of it", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());

    expect(crsStore.mapArea).toStrictEqual(chosenArea());

    // Not displayed yet: where it lies is unknown
    setDataItems([{ data_id: "a", created_at: "1", crs: UTM }]);

    expect(crsStore.mapArea).toStrictEqual(chosenArea());

    showPoint(INSIDE);

    expect(crsStore.mapArea).toStrictEqual(chosenArea());

    showPoint(OUTSIDE);

    expect(crsStore.mapArea).toBeUndefined();
  });

  test("the map does not show the area in another project crs", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    showPoint(INSIDE, LAMBERT);
    crsStore.setProjectCrs(LAMBERT);

    expect(crsStore.mapArea).toBeUndefined();
  });

  test("reset clears the area", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    crsStore.reset();

    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.projectCrs).toBeUndefined();
  });

  test("is exported and imported with the project", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    const snapshot = crsStore.exportStores();
    crsStore.reset();
    crsStore.importStores(snapshot);

    expect(crsStore.chosenArea).toStrictEqual(chosenArea());
    expect(crsStore.isCrsProvisional).toBe(true);
  });

  test("a project without an area opens without the previous one", () => {
    const crsStore = useCrsStore();
    crsStore.setChosenArea(chosenArea());
    crsStore.importStores({ projectCrs: LAMBERT });

    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.projectCrs).toStrictEqual(LAMBERT);
  });

  test("an app without the basemap option forgets the area with its automatic crs", () => {
    setBasemapOption(false);
    setDataItems([{ data_id: "local", created_at: "1" }]);
    const crsStore = useCrsStore();
    crsStore.importStores({ projectCrs: UTM, chosenArea: chosenArea() });

    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.projectCrs).toBeUndefined();
  });

  test("an app without the basemap option keeps the crs its data are in", () => {
    setBasemapOption(false);
    setDataItems([{ data_id: "a", created_at: "1", crs: UTM }]);
    const crsStore = useCrsStore();
    crsStore.importStores({ projectCrs: UTM, chosenArea: chosenArea() });

    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.projectCrs).toStrictEqual(UTM);
  });

  test("an app without the basemap option keeps the crs picked by the user", () => {
    setBasemapOption(false);
    const crsStore = useCrsStore();
    crsStore.importStores({ projectCrs: UTM, chosenArea: chosenArea(false) });

    expect(crsStore.chosenArea).toBeUndefined();
    expect(crsStore.projectCrs).toStrictEqual(UTM);
  });
});
