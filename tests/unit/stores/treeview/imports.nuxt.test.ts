// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { openedView } from "@ogw_tests/unit/helpers/treeview_store";
import { setupActivePinia } from "@ogw_tests/utils";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

describe("treeview store imports", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("an import unfolds its group once", async () => {
    const treeviewStore = useTreeviewStore();
    await treeviewStore.whileImporting(async () => {
      await treeviewStore.whilePendingImport("BRep", "a.og_brep", Promise.resolve());

      expect(openedView("main")?.opened).toStrictEqual(["BRep"]);

      // Folded by the user meanwhile
      treeviewStore.setOpened("main", []);
      treeviewStore.revealImport("BRep", "a");
    });

    expect(openedView("main")?.opened).toStrictEqual([]);

    await treeviewStore.whileImporting(async () => {
      await treeviewStore.whilePendingImport("BRep", "b.og_brep", Promise.resolve());
    });

    expect(openedView("main")?.opened).toStrictEqual(["BRep"]);
  });

  test("only the first row of an import is revealed", async () => {
    const treeviewStore = useTreeviewStore();
    await treeviewStore.whileImporting(async () => {
      treeviewStore.revealImport("BRep", "a");
      treeviewStore.revealImport("PointSet3D", "b");
      await Promise.resolve();
    });

    expect(treeviewStore.rowToReveal).toBe("a");
  });

  test("the first data is revealed in place of its pending file", async () => {
    const treeviewStore = useTreeviewStore();
    await treeviewStore.whileImporting(async () => {
      const importing = treeviewStore.whilePendingImport("BRep", "a.og_brep", Promise.resolve());

      expect(treeviewStore.rowToReveal).toBe(treeviewStore.pendingImports[0]?.id);

      await importing;
      treeviewStore.revealImport("BRep", "a");
      treeviewStore.revealImport("BRep", "b");
    });

    expect(treeviewStore.rowToReveal).toBe("a");
  });

  test("a new import replaces the new data of the previous one, even failed", async () => {
    const treeviewStore = useTreeviewStore();
    const failing = treeviewStore.whileImporting(async () => {
      treeviewStore.markAsNew("a");
      await Promise.reject(new Error("conversion failed"));
    });

    await expect(failing).rejects.toThrow("conversion failed");
    expect(treeviewStore.newDataIds).toStrictEqual(["a"]);

    await treeviewStore.whileImporting(async () => {
      treeviewStore.markAsNew("b");
      await Promise.resolve();
    });

    expect(treeviewStore.newDataIds).toStrictEqual(["b"]);
  });

  test("an import started during another one joins it", async () => {
    const treeviewStore = useTreeviewStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const first = treeviewStore.whileImporting(async () => {
      treeviewStore.markAsNew("a");
      await promise;
    });
    await treeviewStore.whileImporting(async () => {
      treeviewStore.markAsNew("b");
      await Promise.resolve();
    });
    resolve("done");
    await first;

    expect(treeviewStore.newDataIds).toStrictEqual(["a", "b"]);
  });

  test("a data seen, removed or cleared is no longer new", () => {
    const treeviewStore = useTreeviewStore();
    for (const id of ["a", "b", "c"]) {
      treeviewStore.addItem("BRep", id, id, `geode-${id}`, "model");
      treeviewStore.markAsNew(id);
    }
    treeviewStore.markAsSeen("a");
    treeviewStore.removeItem("b");

    expect(treeviewStore.newDataIds).toStrictEqual(["c"]);

    treeviewStore.clear();

    expect(treeviewStore.newDataIds).toStrictEqual([]);
  });
});
