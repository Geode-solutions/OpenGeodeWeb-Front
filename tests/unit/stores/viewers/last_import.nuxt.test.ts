// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { mockViewer } from "@ogw_tests/unit/helpers/viewers";
import { openedView } from "@ogw_tests/unit/helpers/treeview_store";
import { setupActivePinia } from "@ogw_tests/utils";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

describe("viewers store last import", () => {
  beforeEach(async () => {
    setupActivePinia();
    mockViewer();
    await useViewersStore().resetViewers();
  });

  test("an import unfolds its group once", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.whileImporting(async () => {
      await viewersStore.whilePendingImport("BRep", "a.og_brep", Promise.resolve());

      expect(openedView("main")?.opened).toStrictEqual(["BRep"]);

      // Folded by the user meanwhile
      useTreeviewStore("viewer_1").setOpened("main", []);
      viewersStore.revealData("BRep", "a");
    });

    expect(openedView("main")?.opened).toStrictEqual([]);

    await viewersStore.whileImporting(async () => {
      await viewersStore.whilePendingImport("BRep", "b.og_brep", Promise.resolve());
    });

    expect(openedView("main")?.opened).toStrictEqual(["BRep"]);
  });

  test("an import unfolds its group in every viewer", async () => {
    const viewersStore = useViewersStore();
    viewersStore.viewers.push({ id: "viewer_2", name: "Viewer 2", view_id: "view_2" });

    await viewersStore.whileImporting(async () => {
      viewersStore.revealData("BRep", "a");
      await Promise.resolve();
    });

    for (const viewerId of viewersStore.viewerIdList) {
      expect(useTreeviewStore(viewerId).opened_views[0]?.opened).toStrictEqual(["BRep"]);
    }
  });

  test("only the first data of an import is revealed, in place of its pending file", async () => {
    const viewersStore = useViewersStore();
    await viewersStore.whileImporting(async () => {
      const importing = viewersStore.whilePendingImport("BRep", "a.og_brep", Promise.resolve());

      expect(viewersStore.rowToReveal).toBe(viewersStore.pendingImports[0]?.id);

      await importing;
      viewersStore.revealData("BRep", "a");
      viewersStore.revealData("PointSet3D", "b");

      expect(viewersStore.rowToReveal).toBe("a");
    });

    // A viewer opened later does not scroll to it
    expect(viewersStore.rowToReveal).toBeUndefined();
  });

  test("another data is revealed when the first file fails last", async () => {
    const viewersStore = useViewersStore();
    const { promise, reject } = Promise.withResolvers<string>();
    await viewersStore.whileImporting(async () => {
      const failing = viewersStore.whilePendingImport("BRep", "a.og_brep", promise);
      viewersStore.revealData("BRep", "b");

      expect(viewersStore.rowToReveal).toBe(viewersStore.pendingImports[0]?.id);

      reject(new Error("conversion failed"));

      await expect(failing).rejects.toThrow("conversion failed");
      expect(viewersStore.rowToReveal).toBe("b");
    });
  });

  test("a new import replaces the new data of the previous one, even failed", async () => {
    const viewersStore = useViewersStore();
    const failing = viewersStore.whileImporting(async () => {
      viewersStore.markAsNew("a");
      await Promise.reject(new Error("conversion failed"));
    });

    await expect(failing).rejects.toThrow("conversion failed");
    expect(viewersStore.newDataIds).toStrictEqual(new Set(["a"]));

    await viewersStore.whileImporting(async () => {
      viewersStore.markAsNew("b");
      await Promise.resolve();
    });

    expect(viewersStore.newDataIds).toStrictEqual(new Set(["b"]));
  });

  test("an import started during another one joins it", async () => {
    const viewersStore = useViewersStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const first = viewersStore.whileImporting(async () => {
      viewersStore.markAsNew("a");
      await promise;
    });
    await viewersStore.whileImporting(async () => {
      viewersStore.markAsNew("b");
      await Promise.resolve();
    });
    resolve("done");
    await first;

    expect(viewersStore.newDataIds).toStrictEqual(new Set(["a", "b"]));
  });

  test("a data seen, removed or cleared is no longer new", async () => {
    const viewersStore = useViewersStore();
    for (const id of ["a", "b", "c"]) {
      viewersStore.markAsNew(id);
    }
    viewersStore.markAsSeen("a");
    await viewersStore.removeData("b");

    expect(viewersStore.newDataIds).toStrictEqual(new Set(["c"]));

    viewersStore.clear();

    expect(viewersStore.newDataIds).toStrictEqual(new Set());
  });
});
