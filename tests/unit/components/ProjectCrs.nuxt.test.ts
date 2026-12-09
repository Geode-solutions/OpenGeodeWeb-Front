// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { mountProjectCrsWidget } from "@ogw_tests/unit/helpers/project_crs_widget";
import { useCrsStore } from "@ogw_front/stores/crs";

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const WIDGET = '[data-testid="projectCrs"]';

vi.setConfig({ testTimeout: 10_000 });

describe("project crs widget", () => {
  test("shows no crs before the first georeferenced data", async () => {
    const wrapper = await mountProjectCrsWidget(() => {
      // No data: no project CRS
    });

    expect(wrapper.get(WIDGET).text()).toContain("No CRS");
  });

  test("shows the project crs and asks for its edit", async () => {
    const wrapper = await mountProjectCrsWidget((store) => {
      store.enableCrsEdit();
      store.setProjectCrs(LAMBERT);
    });

    expect(wrapper.get(WIDGET).text()).toContain("CRS: EPSG:2154 · RGF93 v1 / Lambert-93");

    await wrapper.get(WIDGET).trigger("click");

    expect(useCrsStore().projectCrsEditRequest).toBe(true);
  });

  test("cannot be edited when no app hosts the dialog", async () => {
    const wrapper = await mountProjectCrsWidget((store) => {
      store.setProjectCrs(LAMBERT);
    });

    expect(wrapper.get(WIDGET).attributes("disabled")).toBeDefined();
  });
});
