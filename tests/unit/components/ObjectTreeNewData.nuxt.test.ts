// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";
import type { SetupContext } from "vue";
import type { VueWrapper } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import CommonTreeView from "@ogw_front/components/Viewer/ObjectTree/Base/CommonTreeView.vue";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { alwaysViewable } from "@ogw_tests/unit/helpers/object_tree";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const SEEN_DELAY = 100;
const CROSSING_DELAY = 50;
const ROWS = 50;
const ROW_HEIGHT = 28;

// An image: the hover highlight skips it, its dot must still clear
const item = { id: "image", viewer_object_type: "image", geode_object_type: "RasterImage2D" };

async function mountTree(): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  useViewersStore().markAsNew(item.id);
  const wrapper = await mountSuspended(GlobalObjects, {
    global: { plugins: [vuetify, pinia], stubs: { CommonTreeView: true } },
    props: { viewerId: "viewer_1" },
  });
  vi.useFakeTimers();
  return wrapper;
}

describe("new data in the objects tree", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("a row hovered long enough is seen", async () => {
    const wrapper = await mountTree();
    const tree = wrapper.findComponent(CommonTreeView);
    tree.vm.$emit("mouseenter:item", item);
    vi.advanceTimersByTime(SEEN_DELAY - 1);

    expect(useViewersStore().newDataIds).toStrictEqual(new Set([item.id]));

    vi.advanceTimersByTime(1);

    expect(useViewersStore().newDataIds).toStrictEqual(new Set());
  });

  test("a row only crossed by the mouse stays new", async () => {
    const wrapper = await mountTree();
    const tree = wrapper.findComponent(CommonTreeView);
    tree.vm.$emit("mouseenter:item", item);
    vi.advanceTimersByTime(CROSSING_DELAY);
    tree.vm.$emit("mouseleave:item", item);
    vi.advanceTimersByTime(SEEN_DELAY);

    expect(useViewersStore().newDataIds).toStrictEqual(new Set([item.id]));
  });

  test("a row that becomes new under the mouse is seen", async () => {
    const wrapper = await mountTree();
    const viewersStore = useViewersStore();
    viewersStore.markAsSeen(item.id);
    wrapper.findComponent(CommonTreeView).vm.$emit("mouseenter:item", item);
    vi.advanceTimersByTime(SEEN_DELAY);
    viewersStore.markAsNew(item.id);

    expect(viewersStore.newDataIds).toStrictEqual(new Set([item.id]));

    vi.advanceTimersByTime(SEEN_DELAY);

    expect(viewersStore.newDataIds).toStrictEqual(new Set());
  });

  test("the tree scrolls to an imported data once it lists it", async () => {
    const pinia = setupActivePinia();
    const dataStyleStore = useDataStyleStore("viewer_1");
    dataStyleStore.setVisibility = mockAs<typeof dataStyleStore.setVisibility>(
      vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    );
    const scrollToRow = vi.fn<(id: string) => void>();
    await mountSuspended(GlobalObjects, {
      global: {
        plugins: [vuetify, pinia],
        stubs: {
          CommonTreeView: {
            setup: (_props: unknown, { expose }: SetupContext): (() => undefined) => {
              expose({ scrollToRow });
              return () => undefined;
            },
          },
        },
      },
      props: { viewerId: "viewer_1" },
    });
    useViewersStore().revealData("BRep", "a");
    await nextTick();

    expect(scrollToRow).not.toHaveBeenCalled();

    useTreeviewStore("viewer_1").addItem("BRep", "a", "a", "geode-a", "model");
    await nextTick();

    expect(scrollToRow).toHaveBeenCalledExactlyOnceWith("a");
  });

  test("a clicked row is seen at once", async () => {
    const wrapper = await mountTree();
    wrapper.findComponent(CommonTreeView).vm.$emit("click:item", item);

    expect(useViewersStore().newDataIds).toStrictEqual(new Set());
  });

  test("the tree scrolls to a row just added, given by its id", async () => {
    const items = Array.from({ length: ROWS }, (_row, index) => ({
      id: `row${index}`,
      title: `Row ${index}`,
    }));
    const wrapper = await mountSuspended(CommonTreeView, {
      global: { plugins: [vuetify, setupActivePinia()] },
      props: {
        items: [],
        selected: [],
        opened: [],
        active: [],
        scrollTop: 0,
        options: {},
        isRowViewable: alwaysViewable,
      },
    });
    // Scrolled to as soon as it is added
    await wrapper.setProps({ items });
    mockAs<{ scrollToRow: (id: string) => void }>(wrapper.vm).scrollToRow(`row${ROWS - 1}`);
    await nextTick();

    // The container has no height in the tests: the bottom of the row is the scroll
    expect(wrapper.find(".common-tree-view").element.scrollTop).toBe(ROWS * ROW_HEIGHT);
  });
});
