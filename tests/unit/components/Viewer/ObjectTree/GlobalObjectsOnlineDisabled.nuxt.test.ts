// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import type { VueWrapper } from "@vue/test-utils";

// Local imports
import { clickEye, eyeButton, eyeHint, mountOnlineTree } from "@ogw_tests/unit/helpers/online_tree";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { useBasemapStore } from "@ogw_front/stores/basemap";

vi.setConfig({ testTimeout: 10_000 });

const GROUP = "Online data";
const HINT = "Turn on a map or the topography first";

describe("eye of the online data with nothing to show", () => {
  let mocks = createTopographyMocks();

  beforeEach(() => {
    mocks = createTopographyMocks();
  });

  // A project saved without any map
  async function mountTreeWithoutMaps(): Promise<VueWrapper> {
    const pinia = await setupTopography(mocks);
    await useBasemapStore().importStores({ maps: [] });
    const wrapper = await mountOnlineTree(pinia);
    return wrapper;
  }

  test("it is greyed, and says what to do", async () => {
    const wrapper = await mountTreeWithoutMaps();

    expect(eyeButton(wrapper, GROUP).attributes()).toHaveProperty("disabled");
    expect(eyeHint(wrapper, GROUP)).toBe(HINT);
    expect(eyeButton(wrapper, "Basemap").attributes()).not.toHaveProperty("disabled");

    wrapper.unmount();
  });

  test("it can be used once the topography is on, and still when it has hidden it", async () => {
    const wrapper = await mountTreeWithoutMaps();
    await showTopography();
    await wrapper.vm.$nextTick();

    expect(eyeButton(wrapper, GROUP).attributes()).not.toHaveProperty("disabled");
    expect(eyeHint(wrapper, GROUP)).toBeUndefined();

    await clickEye(wrapper, GROUP);

    expect(eyeButton(wrapper, GROUP).attributes()).not.toHaveProperty("disabled");

    wrapper.unmount();
  });

  test("it is greyed once the last map is hidden on its own", async () => {
    const pinia = await setupTopography(mocks);
    await useBasemapStore().rebuild();
    const wrapper = await mountOnlineTree(pinia);

    expect(eyeButton(wrapper, GROUP).attributes()).not.toHaveProperty("disabled");

    await clickEye(wrapper, "Satellite");

    expect(eyeButton(wrapper, GROUP).attributes()).toHaveProperty("disabled");

    wrapper.unmount();
  });
});
