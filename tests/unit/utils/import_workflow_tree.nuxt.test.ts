// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { importFile, importWorkflowFromSnapshot } from "@ogw_front/utils/import_workflow";
import { isLoading, mockFileImportStores } from "@ogw_tests/unit/helpers/import_workflow";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { openedView } from "@ogw_tests/unit/helpers/treeview_store";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

const SURFACE = { id: "surface", name: "surface", viewer_object_type: "mesh" };

describe("import progress in the object tree", () => {
  setupActivePinia();

  test("shows the file as pending in the tree until its objects arrive", async () => {
    const { request } = mockFileImportStores({ data: [SURFACE] });
    const { promise, resolve } = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(promise);

    const importing = importFile("folder/surface.vtp", "PolygonalSurface3D");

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
    const { request } = mockFileImportStores({ data: [SURFACE] });
    request.mockRejectedValueOnce(new Error("conversion failed"));

    await expect(importFile("broken.vtp", "PolygonalSurface3D")).rejects.toThrow(
      "conversion failed",
    );
    expect(useViewersStore().pendingImports).toStrictEqual([]);
  });

  test("an object shows as loading until it is in the viewer", async () => {
    const { request, addHybridItem } = mockFileImportStores({ data: [SURFACE] });
    request.mockResolvedValueOnce({ data: [{ ...SURFACE, id: "slow_surface" }] });
    const loadingStates: (boolean | undefined)[] = [];
    addHybridItem.mockImplementation(() => {
      loadingStates.push(isLoading("slow_surface"));
    });

    await importFile("surface.vtp", "PolygonalSurface3D");

    expect(loadingStates).toStrictEqual([true]);
    expect(isLoading("slow_surface")).toBe(false);
  });

  test("an object stops loading when its import fails", async () => {
    const { request, addHybridItem } = mockFileImportStores({ data: [SURFACE] });
    request.mockResolvedValueOnce({ data: [{ ...SURFACE, id: "broken_surface" }] });
    addHybridItem.mockRejectedValueOnce(new Error("viewer failed"));

    await expect(importFile("surface.vtp", "PolygonalSurface3D")).rejects.toThrow("viewer failed");
    expect(isLoading("broken_surface")).toBe(false);
  });
});

describe("imported data highlighted in the object tree", () => {
  const item = {
    ...SURFACE,
    geode_id: "geode",
    geode_object_type: "PolygonalSurface3D",
    viewer_object_type: "mesh",
  } as const;

  beforeEach(() => {
    setupActivePinia();
  });

  test("an imported object is new once loaded, in its unfolded group", async () => {
    const { addHybridItem } = mockFileImportStores({ data: [item] });
    const viewersStore = useViewersStore();
    const newWhileLoading: string[][] = [];
    addHybridItem.mockImplementation(() => {
      newWhileLoading.push([...viewersStore.newDataIds]);
    });

    await importFile("surface.vtp", "PolygonalSurface3D");

    expect(newWhileLoading).toStrictEqual([[]]);
    expect(viewersStore.newDataIds).toStrictEqual(new Set(["surface"]));
    expect(openedView("main")?.opened).toStrictEqual(["PolygonalSurface3D"]);
  });

  test("the data of an opened project are not new and unfold nothing", async () => {
    mockFileImportStores({ data: [item] });
    const hybridViewerStore = useHybridViewerStore("viewer_1");
    hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
      vi.fn<() => void>(),
    );

    // A project holds data ids: its migrations replace the id of older projects
    await importWorkflowFromSnapshot([{ ...item, data_id: item.id }]);

    const viewersStore = useViewersStore();

    expect(isLoading("surface")).toBe(false);
    expect(viewersStore.newDataIds).toStrictEqual(new Set());
    expect(viewersStore.rowToReveal).toBeUndefined();
    expect(openedView("main")?.opened).toStrictEqual([]);
  });
});
