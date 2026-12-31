// Third party imports
import { type VueWrapper, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import ChooseLocationDialog from "@ogw_front/components/Location/ChooseLocationDialog.vue";
import { consola } from "consola";
import { useBackStore } from "@ogw_front/stores/back";

vi.setConfig({ testTimeout: 10_000 });
// The dialog overlay reads the visual viewport, missing from happy-dom
vi.stubGlobal("visualViewport", new EventTarget());

// The file of the globe, as slow or as missing as a test wants it
const { loadGlobe } = vi.hoisted(() => ({ loadGlobe: vi.fn<() => Promise<void>>() }));

vi.mock(import("maplibre-gl"));
vi.mock(import("@ogw_front/components/Location/GlobeMap.vue"), async (importOriginal) => {
  await loadGlobe();
  const original = await importOriginal();
  return original;
});

function mountDialog(): VueWrapper {
  return mount(ChooseLocationDialog, {
    global: { plugins: [vuetify] },
    props: { show: true },
    attachTo: document.body,
  });
}

describe("choose location dialog, while the globe loads", () => {
  let wrapper: VueWrapper | undefined = undefined;

  beforeEach(() => {
    setupActivePinia();
    loadGlobe.mockReset();
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ attribution: "EOX", max_zoom: 14 });
  });

  afterEach(() => {
    wrapper?.unmount();
  });

  test("tells that the globe cannot be displayed when its file is missing", async () => {
    const logError = vi.spyOn(consola, "error").mockReturnValue(undefined);
    loadGlobe.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    wrapper = mountDialog();
    await vi.waitFor(() => {
      expect(document.body.textContent).toContain("The globe cannot be displayed");
    });

    expect(document.body.querySelector(".globe-loading")).toBeNull();
    expect(logError).toHaveBeenCalledExactlyOnceWith(
      "Failed to display the globe:",
      expect.any(Error),
    );
  });

  test("shows no globe once closed before its file came", async () => {
    const file = Promise.withResolvers<undefined>();
    loadGlobe.mockReturnValueOnce(file.promise);
    wrapper = mountDialog();
    await vi.waitFor(() => {
      expect(loadGlobe.mock.lastCall).toBeDefined();
    });
    await wrapper.setProps({ show: false });
    file.resolve(undefined);
    await vi.dynamicImportSettled();
    await flushPromises();

    // The globe asks for its imagery as soon as it is there
    expect(useBackStore().request).not.toHaveBeenCalled();
  });
});
