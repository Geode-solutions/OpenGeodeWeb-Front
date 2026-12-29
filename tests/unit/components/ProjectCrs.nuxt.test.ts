// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import {
  PROJECT_CRS_VIEWER_ID,
  mountProjectCrsWidget,
} from "@ogw_tests/unit/helpers/project_crs_widget";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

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

  test("takes the scene text color of its viewer", async () => {
    const wrapper = await mountProjectCrsWidget(() => {
      // The color does not depend on the project CRS
    });

    useDataStyleStore(PROJECT_CRS_VIEWER_ID).sceneStyle.text.color = {
      red: 255,
      green: 255,
      blue: 255,
      alpha: 1,
    };
    await nextTick();

    expect(wrapper.get<HTMLElement>(WIDGET).element.style.color).toBe("rgb(255, 255, 255)");
  });
});
