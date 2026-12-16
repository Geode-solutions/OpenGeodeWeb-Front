// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import CommonTreeView from "@ogw_front/components/Viewer/ObjectTree/Base/CommonTreeView.vue";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { alwaysViewable } from "@ogw_tests/unit/helpers/object_tree";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const SEEN_DELAY = 300;
const CROSSING_DELAY = 100;
const ROWS = 50;
const ROW_HEIGHT = 28;

// An image: the hover highlight skips it, its dot must still clear
const item = { id: "image", viewer_object_type: "image", geode_object_type: "RasterImage2D" };

async function mountTree(): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  useTreeviewStore().markAsNew(item.id);
  const wrapper = await mountSuspended(GlobalObjects, {
    global: { plugins: [vuetify, pinia], stubs: { CommonTreeView: true } },
  });
  vi.useFakeTimers();
  return wrapper;
}

describe("new data in the objects tree", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("a row hovered long enough is seen", async () => {
    const wrapper = await mountTree();
    const tree = wrapper.findComponent(CommonTreeView);
    tree.vm.$emit("row:enter", item);
    vi.advanceTimersByTime(SEEN_DELAY - 1);

    expect(useTreeviewStore().newDataIds).toStrictEqual([item.id]);

    vi.advanceTimersByTime(1);

    expect(useTreeviewStore().newDataIds).toStrictEqual([]);
  });

  test("a row only crossed by the mouse stays new", async () => {
    const wrapper = await mountTree();
    const tree = wrapper.findComponent(CommonTreeView);
    tree.vm.$emit("row:enter", item);
    vi.advanceTimersByTime(CROSSING_DELAY);
    tree.vm.$emit("row:leave", item);
    vi.advanceTimersByTime(SEEN_DELAY);

    expect(useTreeviewStore().newDataIds).toStrictEqual([item.id]);
  });

  test("a clicked row is seen at once", async () => {
    const wrapper = await mountTree();
    wrapper.findComponent(CommonTreeView).vm.$emit("click:item", item);

    expect(useTreeviewStore().newDataIds).toStrictEqual([]);
  });

  test("the tree scrolls to a row given by its id", async () => {
    const items = Array.from({ length: ROWS }, (_row, index) => ({
      id: `row${index}`,
      title: `Row ${index}`,
    }));
    const wrapper = await mountSuspended(CommonTreeView, {
      global: { plugins: [vuetify, setupActivePinia()] },
      props: {
        items,
        selected: [],
        opened: [],
        active: [],
        scrollTop: 0,
        options: {},
        isRowViewable: alwaysViewable,
      },
    });
    await mockAs<{ scrollToRow: (id: string) => Promise<void> }>(wrapper.vm).scrollToRow(
      `row${ROWS - 1}`,
    );

    // The container has no height in the tests: the bottom of the row is the scroll
    expect(wrapper.find(".common-tree-view").element.scrollTop).toBe(ROWS * ROW_HEIGHT);
  });
});
