import { beforeEach, describe, expect, test, vi } from "vitest";
import { importItem } from "@ogw_front/utils/import_item";
import { mesh } from "@ogw_tests/unit/helpers/hybrid_detail";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

vi.setConfig({ testTimeout: 10_000 });

describe("the detail asked by an import", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
  });

  test("an import counts its pending detail once", async () => {
    const detail = Promise.withResolvers<unknown>();
    const request = vi.spyOn(useBackStore(), "request").mockReturnValue(detail.promise);
    vi.spyOn(useDataStore(), "registerObject").mockResolvedValue(undefined);
    vi.spyOn(useDataStyleStore(), "applyDefaultStyle").mockResolvedValue([]);
    const hybridViewerStore = useHybridViewerStore();
    vi.spyOn(hybridViewerStore, "addItem").mockResolvedValue();

    await importItem(mesh);
    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({ params: { id: mesh.data_id } }),
      );
    });

    expect(hybridViewerStore.pendingRefines).toBe(1);

    detail.resolve({ binary_light_viewable: "detail" });
    await vi.waitFor(() => {
      expect(hybridViewerStore.pendingRefines).toBe(0);
    });
  });
});
