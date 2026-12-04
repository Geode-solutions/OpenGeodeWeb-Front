// oxlint-disable vitest/require-mock-type-parameters
import { type VueWrapper, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { setupActivePinia, viewerProvide, vuetify } from "@ogw_tests/utils";
import GlobalObjects from "@ogw_front/components/Viewer/ObjectTree/Views/GlobalObjects.vue";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const MODEL = { id: "a", title: "corbi", viewer_object_type: "model", geode_object_type: "BRep" };

// Renders the append slot of one model row and lets the test hover it
const TREE_STUB = {
  name: "CommonTreeView",
  props: ["items", "selected", "linked"],
  emits: ["hover:enter", "hover:leave"],
  setup(): { model: typeof MODEL } {
    return { model: MODEL };
  },
  template: `<div>
    <button data-testid='modelRow'
      @mouseenter="$emit('hover:enter', { item: model })"
      @mouseleave="$emit('hover:leave', { item: model })" />
    <slot name="append" :item="model" />
  </div>`,
};

async function mountObjects(): Promise<VueWrapper> {
  const pinia = setupActivePinia();
  setDataItems([]);
  const treeviewStore = useTreeviewStore("viewer_1");
  treeviewStore.addItem("BRep", "corbi", "a", "geode-a", "model");
  const wrapper = await mountSuspended(GlobalObjects, {
    global: {
      provide: viewerProvide,
      plugins: [vuetify, pinia],
      stubs: { CommonTreeView: TREE_STUB, ObjectTreeControls: true },
    },
  });
  return wrapper;
}

function expandButtonColor(wrapper: VueWrapper): unknown {
  const button = wrapper
    .findAllComponents({ name: "VBtn" })
    .find((btn) => btn.attributes("data-testid") === "expandModelComponentsButton");
  return button?.props("color");
}

describe("model tree link in the objects tree", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("the expand button takes the color of the opened model tree", async () => {
    const wrapper = await mountObjects();

    expect(expandButtonColor(wrapper)).toBeUndefined();

    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    await flushPromises();
    const color = treeviewStore.opened_views.find((view) => view.id === "a")?.color;

    expect(color).toBeDefined();
    expect(expandButtonColor(wrapper)).toBe(color);
  });

  test("hovering the model row marks it as the hovered model", async () => {
    const wrapper = await mountObjects();
    const treeviewStore = useTreeviewStore("viewer_1");
    await wrapper.get('[data-testid="modelRow"]').trigger("mouseenter");

    expect(treeviewStore.hoveredModelId).toBe("a");

    await wrapper.get('[data-testid="modelRow"]').trigger("mouseleave");

    expect(treeviewStore.hoveredModelId).toBeUndefined();
  });

  test("the row is linked while its model tree header is hovered", async () => {
    const wrapper = await mountObjects();
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    const tree = wrapper.getComponent({ name: "CommonTreeView" });

    expect(tree.props("linked")).toBeUndefined();

    treeviewStore.setHoveredModel("a");
    await flushPromises();

    expect(tree.props("linked")).toStrictEqual({
      id: "a",
      color: treeviewStore.opened_views.find((view) => view.id === "a")?.color,
    });
  });
});
