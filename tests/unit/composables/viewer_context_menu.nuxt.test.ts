// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { setupActivePinia } from "@ogw_tests/utils";
import { shallowRef } from "vue";
import { useDataStore } from "@ogw_front/stores/data";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useViewerContextMenu } from "@ogw_front/composables/viewer_context_menu";

vi.setConfig({ testTimeout: 10_000 });

const CLICK_X = 50;
const CLICK_Y = 60;
const OBJECT_MENU_RADIUS = 80;

describe("viewer context menu", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("opens the scene menu when nothing is picked", async () => {
    const container = shallowRef(document.createElement("div"));
    const get_block_id = vi
      .fn<() => Promise<{ id: undefined; block_id: undefined }>>()
      .mockResolvedValue({ id: undefined, block_id: undefined });
    const viewerUI = shallowRef({ get_block_id });
    const { openViewerMenu } = useViewerContextMenu(container, viewerUI, "viewer_1");

    await openViewerMenu(new MouseEvent("contextmenu", { clientX: CLICK_X, clientY: CLICK_Y }));

    const menuStore = useMenuStore();

    expect(menuStore.display_menu).toBe(true);
    expect(menuStore.current_id).toBe("scene");
    expect(menuStore.current_meta_data).toStrictEqual({
      viewer_object_type: "scene",
      geode_object_type: "scene",
    });
    // No center button in the scene menu: its items sit closer together than object menus
    expect(menuStore.menuRadius).toBeLessThan(OBJECT_MENU_RADIUS);
  });

  test("keeps the scene menu closed when the overlapping picker is dismissed", async () => {
    const container = shallowRef(document.createElement("div"));
    const get_block_id = vi
      .fn<() => Promise<{ id: undefined; block_id: undefined; dismissed: boolean }>>()
      .mockResolvedValue({ id: undefined, block_id: undefined, dismissed: true });
    const viewerUI = shallowRef({ get_block_id });
    const { openViewerMenu } = useViewerContextMenu(container, viewerUI, "viewer_1");

    await openViewerMenu(new MouseEvent("contextmenu", { clientX: CLICK_X, clientY: CLICK_Y }));

    expect(useMenuStore().display_menu).toBe(false);
  });

  test("a model component without menu items opens no menu", async () => {
    vi.spyOn(useDataStore(), "meshComponentType").mockResolvedValue(undefined);
    const { openTreeMenu } = useViewerContextMenu(
      shallowRef<HTMLElement>(document.createElement("div")),
      // oxlint-disable-next-line unicorn/no-null -- a template ref, null until the viewer is mounted
      shallowRef<null>(null),
      "viewer_1",
    );

    await openTreeMenu({
      event: new MouseEvent("contextmenu"),
      itemId: "component",
      context_type: "model_component",
      modelId: "model",
    });

    expect(useMenuStore().display_menu).toBe(false);
  });

  test("keeps the menu closed for an object without menu items", async () => {
    vi.spyOn(useDataStore(), "item").mockResolvedValue({
      data_id: "graph",
      geode_id: "graph",
      name: "graph",
      visible: true,
      created_at: "",
      viewer_object_type: "mesh",
      geode_object_type: "Graph",
    });
    const get_block_id = vi
      .fn<() => Promise<{ id: string; block_id: undefined }>>()
      .mockResolvedValue({ id: "graph", block_id: undefined });
    const { openViewerMenu } = useViewerContextMenu(
      shallowRef(document.createElement("div")),
      shallowRef({ get_block_id }),
      "viewer_1",
    );

    await openViewerMenu(new MouseEvent("contextmenu", { clientX: CLICK_X, clientY: CLICK_Y }));

    expect(useMenuStore().display_menu).toBe(false);
  });

  test("a basemap row opens the basemap menu without reading any data", async () => {
    const item = vi.spyOn(useDataStore(), "item");
    const openMenu = vi.spyOn(useMenuStore(), "openMenu");
    const { openTreeMenu } = useViewerContextMenu(
      shallowRef<HTMLElement>(document.createElement("div")),
      // oxlint-disable-next-line unicorn/no-null -- a template ref, null until the viewer is mounted
      shallowRef<null>(null),
      "viewer_1",
    );
    const event = new MouseEvent("contextmenu");

    await openTreeMenu({ event, itemId: "basemap", context_type: "basemap" });
    await openTreeMenu({ event, itemId: "basemap:routes", context_type: "basemap" });

    expect(item).not.toHaveBeenCalled();
    expect(openMenu.mock.calls.map(([options]) => [options.id, options.meta_data])).toStrictEqual([
      ["basemap", { viewer_object_type: "basemap", geode_object_type: "Basemap" }],
      ["basemap:routes", { viewer_object_type: "basemap", geode_object_type: "Map" }],
    ]);
  });
});
