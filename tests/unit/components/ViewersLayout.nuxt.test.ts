// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import ViewersLayout from "@ogw_front/components/Viewers/ViewersLayout.vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { useViewersStore } from "@ogw_front/stores/viewers";
import { vuetify } from "@ogw_tests/utils";

const VIEWER_VIEW = '[data-testid="viewerView"]';
const CLOSE_BUTTON = '[data-testid="viewerClose"]';

describe("viewers layout", () => {
  beforeEach(() => {
    const viewersStore = useViewersStore();
    viewersStore.viewers = [
      { id: "viewer_1", name: "Viewer 1", view_id: "1" },
      { id: "viewer_2", name: "Viewer 2", view_id: "2" },
    ];
    vi.spyOn(viewersStore, "closeViewer").mockImplementation(async (viewerId) => {
      viewersStore.viewers = viewersStore.viewers.filter((viewer) => viewer.id !== viewerId);
      await Promise.resolve();
    });
  });

  test("renders one ViewerView per viewer and hides close on the last", async () => {
    const wrapper = await mountSuspended(ViewersLayout, {
      global: { plugins: [vuetify], stubs: { HybridRenderingView: true } },
    });

    expect(wrapper.findAll(VIEWER_VIEW)).toHaveLength(2);
    expect(wrapper.findAll(CLOSE_BUTTON)).toHaveLength(2);

    await wrapper.get(CLOSE_BUTTON).trigger("click");
    await flushPromises();

    expect(wrapper.findAll(VIEWER_VIEW)).toHaveLength(1);
    expect(wrapper.findAll(CLOSE_BUTTON)).toHaveLength(0);
  });
});
