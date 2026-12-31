// Third party imports
import { type VueWrapper, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { MapLibreMap } from "maplibre-gl";

// Local imports
import {
  WORLD,
  fireGlobe,
  moveGlobe,
  refreshTiles,
  setupFakeGlobe,
} from "@ogw_tests/unit/helpers/fake_globe";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import GlobeMap from "@ogw_front/components/Location/GlobeMap.vue";
import { useBackStore } from "@ogw_front/stores/back";

vi.setConfig({ testTimeout: 10_000 });

const { retryMissingTile } = vi.hoisted(() => ({
  retryMissingTile: vi.fn<() => Promise<boolean>>(),
}));

vi.mock(import("maplibre-gl"));
vi.mock(import("@ogw_front/utils/globe_tiles"), async (importOriginal) => {
  const original = await importOriginal();
  return { ...original, retryMissingTile };
});

const PARIS = { west: 2, south: 48, east: 3, north: 49 };

async function mountGlobe(): Promise<VueWrapper> {
  const wrapper = mount(GlobeMap, { global: { plugins: [vuetify] } });
  await vi.waitFor(() => {
    expect(vi.mocked(MapLibreMap).mock.instances).toHaveLength(1);
  });
  return wrapper;
}

describe("globe map", () => {
  let wrapper: VueWrapper | undefined = undefined;

  beforeEach(() => {
    setupActivePinia();
    setupFakeGlobe();
    retryMissingTile.mockReset().mockResolvedValue(true);
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ attribution: "EOX", max_zoom: 14 });
  });

  afterEach(() => {
    wrapper?.unmount();
  });

  test("tells its view once its style is loaded, then when it moves", async () => {
    wrapper = await mountGlobe();

    expect(wrapper.emitted("update:area")).toBeUndefined();

    fireGlobe("style.load");
    moveGlobe(PARIS);

    expect(wrapper.emitted("update:area")).toStrictEqual([[WORLD], [PARIS]]);
  });

  test.each([
    { answer: "that came back asks the view again", isBack: true, calls: [["imagery"]] },
    { answer: "still missing leaves the view alone", isBack: false, calls: [] },
  ])("after a move, a tile $answer", async ({ isBack, calls }) => {
    retryMissingTile.mockResolvedValue(isBack);
    wrapper = await mountGlobe();
    moveGlobe(PARIS);
    await flushPromises();

    expect(retryMissingTile.mock.calls).toStrictEqual([[]]);
    expect(refreshTiles.mock.calls).toStrictEqual(calls);
  });

  // The style then has no imagery: MapLibre would throw
  test("asks no tile again without imagery", async () => {
    vi.spyOn(useBackStore(), "request").mockRejectedValue(new Error("back disconnected"));
    wrapper = await mountGlobe();
    moveGlobe(PARIS);
    await flushPromises();

    expect(retryMissingTile).not.toHaveBeenCalled();
    expect(refreshTiles).not.toHaveBeenCalled();
  });
});
