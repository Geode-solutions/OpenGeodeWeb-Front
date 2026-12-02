// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import ScenesLayout from "@ogw_front/components/Scene/ScenesLayout.vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { vuetify } from "@ogw_tests/utils";

const SCENE_VIEW = '[data-testid="sceneView"]';
const CLOSE_BUTTON = '[data-testid="sceneClose"]';

describe("scenes layout", () => {
  beforeEach(() => {
    const scenesStore = useScenesStore();
    scenesStore.scenes = [
      { id: "viewer_1", name: "Scene 1", view_id: "1" },
      { id: "viewer_2", name: "Scene 2", view_id: "2" },
    ];
    vi.spyOn(scenesStore, "closeScene").mockImplementation(async (viewerId) => {
      scenesStore.scenes = scenesStore.scenes.filter((scene) => scene.id !== viewerId);
      await Promise.resolve();
    });
  });

  test("renders one SceneView per scene and hides close on the last", async () => {
    const wrapper = await mountSuspended(ScenesLayout, {
      global: { plugins: [vuetify], stubs: { HybridRenderingView: true } },
    });

    expect(wrapper.findAll(SCENE_VIEW)).toHaveLength(2);
    expect(wrapper.findAll(CLOSE_BUTTON)).toHaveLength(2);

    await wrapper.get(CLOSE_BUTTON).trigger("click");
    await flushPromises();

    expect(wrapper.findAll(SCENE_VIEW)).toHaveLength(1);
    expect(wrapper.findAll(CLOSE_BUTTON)).toHaveLength(0);
  });
});
