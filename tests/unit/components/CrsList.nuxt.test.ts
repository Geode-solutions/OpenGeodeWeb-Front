// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import CrsList from "@ogw_front/components/CrsList.vue";
import type { DataItem } from "@ogw_front/stores/data";
import type { DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import { WELL_LIST_RESPONSE } from "@ogw_tests/unit/helpers/crs_dialog";
import { clickTestId } from "@ogw_tests/unit/helpers/dom";
import { mockItem } from "@ogw_tests/unit/helpers/crs_dialog_mocks";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });
vi.stubGlobal("visualViewport", new EventTarget());

const { setActiveCrs } = vi.hoisted(() => ({
  setActiveCrs: vi.fn<(...args: unknown[]) => Promise<void>>(),
}));
vi.mock(import("@ogw_front/composables/crs") as Promise<unknown>, () => ({
  useCrs: (): unknown => ({ setActiveCrs }),
}));

const well: DataItem = { ...mockItem, name: "Well" };
const LIST_REQUEST_COUNT = 2;

function mountList(displayedCrs?: DefaultCRS): ReturnType<typeof mount> {
  return mount(CrsList, {
    global: { plugins: [vuetify] },
    props: { itemId: well.data_id, displayedCrs },
    attachTo: document.body,
  });
}

function testIdExists(testId: string): boolean {
  return document.body.querySelector(`[data-testid="${testId}"]`) !== null;
}

// The CRSs that are not active are in the menu of their dimension
async function activateLambert(): Promise<void> {
  clickTestId("crsOthers-3");
  await flushPromises();
  clickTestId("crsActivate-3-EPSG:2154");
  await flushPromises();
}

describe("crs list component", () => {
  beforeEach(() => {
    setupActivePinia();
    setDataItems([]);
    vi.spyOn(useBackStore(), "request").mockResolvedValue(WELL_LIST_RESPONSE);
    setActiveCrs.mockReset().mockResolvedValue(undefined);
  });

  test("lists the crs by dimension, 3D first, and marks the active ones", async () => {
    const wrapper = mountList();
    await flushPromises();

    const titles = [
      ...document.body.querySelectorAll<HTMLElement>('[data-testid^="crsGroup-"]'),
    ].map((group) => group.dataset.testid);

    expect(titles).toStrictEqual(["crsGroup-3", "crsGroup-1"]);
    expect(testIdExists("crsActive-3-position_3D")).toBe(true);

    wrapper.unmount();
  });

  test("keeps the other crs of a dimension in a menu", async () => {
    const wrapper = mountList();
    await flushPromises();

    expect(testIdExists("crsActivate-3-EPSG:2154")).toBe(false);
    expect(testIdExists("crsOthers-1")).toBe(false);

    clickTestId("crsOthers-3");
    await flushPromises();

    expect(
      document.body.querySelector('[data-testid="crsActivate-3-EPSG:2154"]')?.textContent,
    ).toContain("EPSG:2154 — RGF93 v1 / Lambert-93");

    wrapper.unmount();
  });

  test("tells the displayed crs and displays the active one of another dimension", async () => {
    const wrapper = mountList();
    await flushPromises();

    expect(wrapper.find('[data-testid="crsActive-3-position_3D"]').text()).toBe("Displayed");
    expect(testIdExists("crsActive-1-points")).toBe(false);

    clickTestId("crsDisplay-1-points");
    await flushPromises();

    expect(setActiveCrs).toHaveBeenCalledWith(well.data_id, 1, "points");

    wrapper.unmount();
  });

  test("marks the crs chosen to show the data rather than its default one", async () => {
    const wrapper = mountList({ name: "points", dimension: 1 });
    await flushPromises();

    expect(wrapper.find('[data-testid="crsActive-1-points"]').text()).toBe("Displayed");
    expect(testIdExists("crsDisplay-3-position_3D")).toBe(true);

    wrapper.unmount();
  });

  test("shows local coordinates without crs, and a loader before", async () => {
    const { promise, resolve } = Promise.withResolvers<unknown>();
    vi.mocked(useBackStore().request).mockReturnValue(promise);
    const wrapper = mountList();
    await flushPromises();

    expect(testIdExists("crsCurrentLoading")).toBe(true);

    resolve({ crs_list: [] });
    await flushPromises();

    expect(document.body.querySelector('[data-testid="crsCurrentValue"]')?.textContent).toContain(
      "None (local coordinates)",
    );

    wrapper.unmount();
  });

  test("activates a crs and lists them again", async () => {
    const wrapper = mountList();
    await flushPromises();
    await activateLambert();

    expect(setActiveCrs).toHaveBeenCalledWith(well.data_id, 3, "EPSG:2154");
    expect(useBackStore().request).toHaveBeenCalledTimes(LIST_REQUEST_COUNT);
    expect(wrapper.emitted("activated")).toHaveLength(1);

    wrapper.unmount();
  });

  test("warns when the activated crs differs from the project one", async () => {
    useCrsStore().setProjectCrs(UTM);
    const wrapper = mountList();
    await flushPromises();
    await activateLambert();

    expect(testIdExists("crsActiveMismatch")).toBe(true);

    wrapper.unmount();
  });

  test("does not warn when the activated crs is the project one", async () => {
    useCrsStore().setProjectCrs(LAMBERT);
    const wrapper = mountList();
    await flushPromises();
    await activateLambert();

    expect(testIdExists("crsActiveMismatch")).toBe(false);

    wrapper.unmount();
  });
});
