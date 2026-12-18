// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { expandButtonColor, mountObjects } from "@ogw_tests/unit/helpers/global_objects";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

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
