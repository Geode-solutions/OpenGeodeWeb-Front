// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import ProjectCrs from "@ogw_front/components/ProjectCrs.vue";
import ViewersLayout from "@ogw_front/components/Viewers/ViewersLayout.vue";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { useViewersStore } from "@ogw_front/stores/viewers";
import { vuetify } from "@ogw_tests/utils";

const VIEWER_VIEW = '[data-testid="viewerView"]';
const CLOSE_BUTTON = '[data-testid="viewerClose"]';
const SEPARATOR = '[data-testid="viewerSeparatorColumn"]';
const GRID_WIDTH = 200;
const GRID_HEIGHT = 100;
const MOVED_X = 150;

describe("viewers layout", () => {
  beforeEach(() => {
    const viewersStore = useViewersStore();
    viewersStore.viewers = [
      { id: "viewer_1", name: "Viewer 1", view_id: "1" },
      { id: "viewer_2", name: "Viewer 2", view_id: "2" },
    ];
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
      value: (): void => undefined,
      configurable: true,
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, GRID_WIDTH, GRID_HEIGHT),
    );
    vi.spyOn(viewersStore, "closeViewer").mockImplementation(async (viewerId) => {
      viewersStore.viewers = viewersStore.viewers.filter((viewer) => viewer.id !== viewerId);
      await Promise.resolve();
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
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

  test("the project crs is over the last viewer", async () => {
    const wrapper = await mountSuspended(ViewersLayout, {
      global: { plugins: [vuetify], stubs: { HybridRenderingView: true } },
    });

    expect(wrapper.getComponent(ProjectCrs).props("viewerId")).toBe("viewer_2");

    const viewersStore = useViewersStore();
    viewersStore.viewers = viewersStore.viewers.slice(0, 1);
    await flushPromises();

    expect(wrapper.getComponent(ProjectCrs).props("viewerId")).toBe("viewer_1");
  });

  test("a cancelled resize no longer follows the pointer", async () => {
    const wrapper = await mountSuspended(ViewersLayout, {
      global: { plugins: [vuetify], stubs: { HybridRenderingView: true } },
    });
    const separator = wrapper.get(SEPARATOR);
    const columns = wrapper.get(".viewers-grid").attributes("style");

    await separator.trigger("pointerdown", { pointerId: 1 });
    separator.element.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1 }));
    separator.element.dispatchEvent(new PointerEvent("pointermove", { clientX: MOVED_X }));
    await flushPromises();

    expect(wrapper.get(".viewers-grid").attributes("style")).toBe(columns);
  });
});
