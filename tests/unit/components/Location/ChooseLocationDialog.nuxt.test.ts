// Third party imports
import { type VueWrapper, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MapLibreMap } from "maplibre-gl";

// Local imports
import {
  WORLD,
  breakGlobe,
  moveGlobe,
  removeGlobe,
  setupFakeGlobe,
} from "@ogw_tests/unit/helpers/fake_globe";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import ChooseLocationDialog from "@ogw_front/components/Location/ChooseLocationDialog.vue";
import type { GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import { clickTestId } from "@ogw_tests/unit/helpers/dom";
import { useBackStore } from "@ogw_front/stores/back";
import type { useChooseLocation } from "@ogw_front/composables/choose_location";
import { useCrsStore } from "@ogw_front/stores/crs";

vi.setConfig({ testTimeout: 10_000 });
// The dialog overlay reads the visual viewport, missing from happy-dom
vi.stubGlobal("visualViewport", new EventTarget());

const { chooseLocation, ignorePendingChoice } = vi.hoisted(() => ({
  chooseLocation: vi.fn<(area: GeographicArea) => Promise<void>>(),
  ignorePendingChoice: vi.fn<() => void>(),
}));
const canChooseLocation = ref(true);

vi.mock(import("@ogw_front/composables/choose_location"), () => ({
  useChooseLocation: (): ReturnType<typeof useChooseLocation> => ({
    canChooseLocation: computed(() => canChooseLocation.value),
    chooseLocation,
  }),
  ignorePendingChoice,
}));
vi.mock(import("maplibre-gl"));

const ATTRIBUTION = "Sentinel-2 cloudless 2016 by EOX";
const HINT = "Zoom in to choose an area";
const FAILURE = "The globe cannot be displayed";
const PARIS = { west: 2, south: 48, east: 3, north: 49 };

function find(testId: string): Element | null {
  return document.body.querySelector(`[data-testid="${testId}"]`);
}

function isStartDisabled(): boolean {
  return find("startHere")?.hasAttribute("disabled") === true;
}

async function mountDialog(): Promise<VueWrapper> {
  const wrapper = mount(ChooseLocationDialog, {
    global: { plugins: [vuetify] },
    props: { show: true },
    attachTo: document.body,
  });
  await vi.waitFor(() => {
    expect(vi.mocked(MapLibreMap).mock.instances).toHaveLength(1);
  });
  return wrapper;
}

async function showView(view: typeof PARIS): Promise<void> {
  moveGlobe(view);
  await flushPromises();
}

describe("choose location dialog", () => {
  let wrapper: VueWrapper | undefined = undefined;

  beforeEach(() => {
    setupActivePinia();
    setupFakeGlobe();
    canChooseLocation.value = true;
    chooseLocation.mockReset().mockResolvedValue(undefined);
    ignorePendingChoice.mockReset();
    vi.spyOn(useBackStore(), "request").mockResolvedValue({
      attribution: ATTRIBUTION,
      max_zoom: 14,
    });
  });

  afterEach(() => {
    wrapper?.unmount();
  });

  test("credits the imagery", async () => {
    wrapper = await mountDialog();
    await flushPromises();
    const link = find("globeAttribution");

    expect(link?.textContent).toContain(ATTRIBUTION);
    expect(link?.getAttribute("href")).toBe("https://cloudless.eox.at");
  });

  test.each([
    { size: "the whole world", view: WORLD },
    { size: "too wide a view", view: { ...PARIS, east: 8.1 } },
    { size: "too high a view", view: { ...PARIS, north: 54.1 } },
  ])("asks to zoom in on $size", async ({ view }) => {
    wrapper = await mountDialog();
    await showView(view);

    expect(isStartDisabled()).toBe(true);
    expect(document.body.textContent).toContain(HINT);
  });

  test("offers to start from a view of 6 degrees", async () => {
    wrapper = await mountDialog();
    await showView({ ...PARIS, east: 8 });

    expect(isStartDisabled()).toBe(false);
    expect(document.body.textContent).not.toContain(HINT);
  });

  test("starts from the view, once, and closes", async () => {
    const answer = Promise.withResolvers<undefined>();
    chooseLocation.mockReturnValueOnce(answer.promise);
    wrapper = await mountDialog();
    await showView(PARIS);
    clickTestId("startHere");
    clickTestId("startHere");
    await flushPromises();

    expect(chooseLocation.mock.calls).toStrictEqual([[PARIS]]);
    expect(isStartDisabled()).toBe(true);
    expect(wrapper.emitted("update:show")).toBeUndefined();

    answer.resolve(undefined);
    await flushPromises();

    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);
  });

  test("stays open when the place cannot be chosen", async () => {
    chooseLocation.mockRejectedValueOnce(new Error("back disconnected"));
    wrapper = await mountDialog();
    await showView(PARIS);
    clickTestId("startHere");
    await flushPromises();

    expect(wrapper.emitted("update:show")).toBeUndefined();
    expect(isStartDisabled()).toBe(false);
  });

  test("gives way to the list of crs", async () => {
    wrapper = await mountDialog();
    clickTestId("knowMyCrs");
    await flushPromises();

    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);
    expect(useCrsStore().projectCrsEditRequest).toBe(true);
  });

  test("removes the map when it closes", async () => {
    wrapper = await mountDialog();
    await wrapper.setProps({ show: false });

    expect(removeGlobe.mock.calls).toStrictEqual([[]]);
  });

  test("creates no map once closed before it was ready", async () => {
    const answer = Promise.withResolvers<unknown>();
    const request = vi.spyOn(useBackStore(), "request").mockReturnValue(answer.promise);
    wrapper = mount(ChooseLocationDialog, {
      global: { plugins: [vuetify] },
      props: { show: true },
      attachTo: document.body,
    });
    await vi.waitFor(() => {
      expect(request.mock.lastCall).toBeDefined();
    });
    await wrapper.setProps({ show: false });
    answer.resolve({ attribution: ATTRIBUTION, max_zoom: 14 });
    await flushPromises();

    expect(MapLibreMap).not.toHaveBeenCalled();
  });

  test("closing while the place is being chosen gives the choice up", async () => {
    const answer = Promise.withResolvers<undefined>();
    chooseLocation.mockReturnValueOnce(answer.promise);
    wrapper = await mountDialog();
    await showView(PARIS);
    clickTestId("startHere");
    await wrapper.setProps({ show: false });

    expect(ignorePendingChoice.mock.calls).toStrictEqual([[]]);

    // The late answer does not close the dialog opened again, where another place can be chosen
    await wrapper.setProps({ show: true });
    await flushPromises();
    await showView(PARIS);

    expect(isStartDisabled()).toBe(false);

    answer.resolve(undefined);
    await flushPromises();

    expect(wrapper.emitted("update:show")).toBeUndefined();
  });

  test("closing without a choice in progress leaves the other choices alone", async () => {
    wrapper = await mountDialog();
    await wrapper.setProps({ show: false });

    expect(ignorePendingChoice).not.toHaveBeenCalled();
  });

  test("closes once a data brings its crs", async () => {
    wrapper = await mountDialog();
    canChooseLocation.value = false;
    await flushPromises();

    expect(wrapper.emitted("update:show")).toStrictEqual([[false]]);
  });

  test("tells when the globe cannot be displayed, until it is opened again", async () => {
    breakGlobe();
    wrapper = await mountDialog();
    await flushPromises();

    expect(document.body.textContent).toContain(FAILURE);
    expect(document.body.textContent).not.toContain(HINT);
    expect(document.body.querySelector(".globe-loading")).toBeNull();
    expect(find("globeAttribution")).toBeNull();

    await wrapper.setProps({ show: false });
    await wrapper.setProps({ show: true });
    await flushPromises();

    expect(find("globeMap")).not.toBeNull();
  });
});
