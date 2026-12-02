// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { type Mock, describe, expect, test, vi } from "vitest";

// Local imports
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { importFile } from "@ogw_front/utils/import_workflow";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

// Viewer 1 is shown, without asking the viewer
function showViewer(): void {
  useViewersStore().$patch((state) => {
    state.viewers = [{ id: "viewer_1", name: "Viewer 1", view_id: "view_viewer_1" }];
    state.contents = { viewer_1: [] };
  });
}

const SURFACE = { id: "surface", name: "surface", viewer_object_type: "mesh" };

// The data are registered in the viewer, which shows them in the viewer
function setup(): { request: Mock; addHybridItem: Mock } {
  showViewer();
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore("viewer_1");
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  const request = vi.fn().mockResolvedValue({ data: [SURFACE] });
  const addHybridItem = vi.fn();
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn().mockResolvedValue(true),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(vi.fn());
  dataStore.isRegistered = mockAs<typeof dataStore.isRegistered>(vi.fn().mockReturnValue(true));
  dataStore.item = mockAs<typeof dataStore.item>(
    vi.fn(async (data_id: string) => {
      await Promise.resolve();
      return { ...SURFACE, data_id, geode_object_type: "PolygonalSurface3D" };
    }),
  );
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(vi.fn().mockResolvedValue(undefined));
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(vi.fn());
  dataStyleStore.applyDefaultStyle = mockAs<typeof dataStyleStore.applyDefaultStyle>(vi.fn());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(addHybridItem);
  return { request, addHybridItem };
}

function isLoading(dataId: string): boolean | undefined {
  return useTreeviewStore("viewer_1")
    .items.flatMap((group) => group.children)
    .find((child) => child.id === dataId)?.loading;
}

describe("import progress in the object tree", () => {
  setupActivePinia();

  test("shows the file as pending in the tree until its objects arrive", async () => {
    const { request } = setup();
    const { promise, resolve } = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(promise);

    const importing = importFile("folder/surface.vtp", "PolygonalSurface3D", "viewer_1");

    expect(useViewersStore().pendingImports).toStrictEqual([
      expect.objectContaining({
        title: "surface.vtp",
        geode_object_type: "PolygonalSurface3D",
        loading: true,
      }),
    ]);

    resolve({ data: [SURFACE] });
    await importing;

    expect(useViewersStore().pendingImports).toStrictEqual([]);
  });

  test("the pending file leaves the tree when its conversion fails", async () => {
    const { request } = setup();
    request.mockRejectedValueOnce(new Error("conversion failed"));

    await expect(importFile("broken.vtp", "PolygonalSurface3D", "viewer_1")).rejects.toThrow(
      "conversion failed",
    );
    expect(useViewersStore().pendingImports).toStrictEqual([]);
  });

  test("an object shows as loading until it is in the viewer", async () => {
    const { request, addHybridItem } = setup();
    request.mockResolvedValueOnce({ data: [{ ...SURFACE, id: "slow_surface" }] });
    const loadingStates: (boolean | undefined)[] = [];
    addHybridItem.mockImplementation(() => {
      loadingStates.push(isLoading("slow_surface"));
    });

    await importFile("surface.vtp", "PolygonalSurface3D", "viewer_1");

    expect(loadingStates).toStrictEqual([true]);
    expect(isLoading("slow_surface")).toBe(false);
  });

  test("an object stops loading when its import fails", async () => {
    const { request, addHybridItem } = setup();
    request.mockResolvedValueOnce({ data: [{ ...SURFACE, id: "broken_surface" }] });
    addHybridItem.mockRejectedValueOnce(new Error("viewer failed"));

    await expect(importFile("surface.vtp", "PolygonalSurface3D", "viewer_1")).rejects.toThrow(
      "viewer failed",
    );
    expect(isLoading("broken_surface")).toBe(false);
  });
});
