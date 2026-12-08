// Third party imports
import { beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";

// Local imports
import { setupActivePinia } from "@ogw_tests/utils";
import { treeviewConfigDb } from "@ogw_internal/database/accessors";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const WIDER_PANEL = 400;

function sortByTitle(itemA: { title: string }, itemB: { title: string }): number {
  return itemA.title.localeCompare(itemB.title, undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

describe("treeview store state", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("initial state", () => {
    const treeviewStore = useTreeviewStore("viewer_1");

    expectTypeOf(treeviewStore.items).toBeArray();
  });
});

describe("treeview store actions", () => {
  test("addItem sorted check", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    const testItems = [
      {
        geode_object_type: "BRep" as const,
        name: "test_brep.og_brep",
        id: "1",
        geode_id: "00000000-0000-0000-0000-000000000001",
        viewer_object_type: "model" as const,
      },
      {
        geode_object_type: "BRep" as const,
        name: "test_brep_2.og_brep",
        id: "2",
        geode_id: "00000000-0000-0000-0000-000000000002",
        viewer_object_type: "model" as const,
      },
      {
        geode_object_type: "EdgedCurve2D" as const,
        name: "test_edgedcurve.og_edc2d",
        id: "2",
        geode_id: "00000000-0000-0000-0000-000000000003",
        viewer_object_type: "mesh" as const,
      },
    ];

    for (const testItem of testItems) {
      treeviewStore.addItem(
        testItem.geode_object_type,
        testItem.name,
        testItem.id,
        testItem.geode_id,
        testItem.viewer_object_type,
      );
      const itemsCopy = [...treeviewStore.items];

      expect(treeviewStore.items).toStrictEqual(itemsCopy.toSorted(sortByTitle));

      for (const item of treeviewStore.items) {
        const childrenCopy = [...item.children];

        expect(item.children).toStrictEqual(childrenCopy.toSorted(sortByTitle));
      }
    }

    expect(treeviewStore.selection).toHaveLength(testItems.length);

    const children = treeviewStore.items.flatMap((item) => item.children);

    expect(children.map((child) => child.geode_id).toSorted()).toStrictEqual(
      testItems.map((testItem) => testItem.geode_id).toSorted(),
    );
  });
});

function viewColor(id: string): string | undefined {
  return useTreeviewStore("viewer_1").opened_views.find((view) => view.id === id)?.color;
}

describe("treeview store model tree link", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("each opened model tree gets its own color", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    treeviewStore.displayAdditionalTree("b", "corbi", "BRep");

    expect(viewColor("a")).toBeDefined();
    expect(viewColor("b")).toBeDefined();
    expect(viewColor("a")).not.toBe(viewColor("b"));
  });

  test("a color stays with its tree when another one closes", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    treeviewStore.displayAdditionalTree("b", "corbi", "BRep");
    const colorB = viewColor("b");
    treeviewStore.closeView("a");

    expect(viewColor("b")).toBe(colorB);

    // The freed color goes to the next tree, never the one still in use
    treeviewStore.displayAdditionalTree("c", "other", "BRep");

    expect(viewColor("c")).not.toBe(colorB);
  });

  test("model trees restored without a color get distinct ones", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.importStores({
      opened_views: [
        { type: "object", id: "main", title: "Objects", scrollTop: 0, opened: [] },
        { type: "component", id: "a", title: "corbi", scrollTop: 0, opened: [] },
        { type: "component", id: "b", title: "corbi", scrollTop: 0, opened: [] },
      ],
    });

    expect(viewColor("main")).toBeUndefined();
    expect(viewColor("a")).toBeDefined();
    expect(viewColor("b")).toBeDefined();
    expect(viewColor("a")).not.toBe(viewColor("b"));
  });

  test("hovered model is shared and cleared", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.setHoveredModel("a");

    expect(treeviewStore.hoveredModelId).toBe("a");

    treeviewStore.setHoveredModel(undefined);

    expect(treeviewStore.hoveredModelId).toBeUndefined();
  });

  test("closing a hovered view clears the hovered model", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    treeviewStore.setHoveredModel("a");
    treeviewStore.closeView("a");

    expect(treeviewStore.hoveredModelId).toBeUndefined();
  });

  test("closing another view keeps the hovered model", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.displayAdditionalTree("a", "corbi", "BRep");
    treeviewStore.setHoveredModel("b");
    treeviewStore.closeView("a");

    expect(treeviewStore.hoveredModelId).toBe("b");
  });

  test("removing a hovered data clears the hovered model", () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    treeviewStore.addItem("BRep", "corbi", "a", "geode-a", "model");
    treeviewStore.setHoveredModel("a");
    treeviewStore.removeItem("a");

    expect(treeviewStore.hoveredModelId).toBeUndefined();
  });
});

describe("treeview store per viewer", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("opened views are kept per viewer", () => {
    useTreeviewStore("viewer_1").displayAdditionalTree("a", "corbi", "BRep");

    expect(useTreeviewStore("viewer_1").opened_views.map((view) => view.id)).toContain("a");
    expect(useTreeviewStore("viewer_2").opened_views.map((view) => view.id)).not.toContain("a");
  });

  test("each viewer saves its own config row", async () => {
    useTreeviewStore("viewer_1").displayAdditionalTree("a", "corbi", "BRep");
    useTreeviewStore("viewer_2").setPanelWidth(WIDER_PANEL);
    await vi.waitFor(async () => {
      const row1 = await treeviewConfigDb().get("viewer_1");
      const row2 = await treeviewConfigDb().get("viewer_2");

      expect(row1?.opened_views.map((view) => view.id)).toContain("a");
      expect(row2?.panelWidth).toBe(WIDER_PANEL);
    });
    const row2 = await treeviewConfigDb().get("viewer_2");

    expect(row2?.opened_views.map((view) => view.id)).not.toContain("a");
  });
});
