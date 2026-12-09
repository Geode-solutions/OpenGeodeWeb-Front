// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { isLoading, mockFileImportStores } from "@ogw_tests/unit/helpers/import_workflow";
import { importFile } from "@ogw_front/utils/import_workflow";
import { setupActivePinia } from "@ogw_tests/utils";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const SURFACE = { id: "surface", name: "surface", viewer_object_type: "mesh" };

describe("import progress in the object tree", () => {
  setupActivePinia();

  test("shows the file as pending in the tree until its objects arrive", async () => {
    const { request } = mockFileImportStores({ data: [SURFACE] });
    const treeviewStore = useTreeviewStore();
    const { promise, resolve } = Promise.withResolvers<unknown>();
    request.mockReturnValueOnce(promise);

    const importing = importFile("folder/surface.vtp", "PolygonalSurface3D");

    expect(treeviewStore.pendingImports).toStrictEqual([
      expect.objectContaining({
        title: "surface.vtp",
        geode_object_type: "PolygonalSurface3D",
        loading: true,
      }),
    ]);

    resolve({ data: [SURFACE] });
    await importing;

    expect(treeviewStore.pendingImports).toStrictEqual([]);
  });

  test("the pending file leaves the tree when its conversion fails", async () => {
    const { request } = mockFileImportStores({ data: [SURFACE] });
    request.mockRejectedValueOnce(new Error("conversion failed"));

    await expect(importFile("broken.vtp", "PolygonalSurface3D")).rejects.toThrow(
      "conversion failed",
    );
    expect(useTreeviewStore().pendingImports).toStrictEqual([]);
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
