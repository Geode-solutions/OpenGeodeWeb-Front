// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { mockViewer } from "@ogw_tests/unit/stores/viewers_helpers";
import { setupActivePinia } from "@ogw_tests/utils";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

describe("viewers store import state", () => {
  beforeEach(async () => {
    setupActivePinia();
    mockViewer();
    await useViewersStore().resetViewers();
  });

  test("whilePendingImport lists the file until its conversion is done", async () => {
    const viewersStore = useViewersStore();
    const { promise, resolve } = Promise.withResolvers<string>();

    const importing = viewersStore.whilePendingImport("BRep", "/tmp/corbi.og_brep", promise);

    expect(viewersStore.pendingImports.map((pending) => pending.title)).toStrictEqual([
      "corbi.og_brep",
    ]);

    resolve("done");

    await expect(importing).resolves.toBe("done");
    expect(viewersStore.pendingImports).toStrictEqual([]);
  });

  test("a pending import is no longer selected once it is done", async () => {
    const viewersStore = useViewersStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const importing = viewersStore.whilePendingImport("BRep", "corbi.og_brep", promise);
    useTreeviewStore("viewer_1").selection = viewersStore.pendingImports.map(
      (pending) => pending.id,
    );

    resolve("done");
    await importing;

    expect(useTreeviewStore("viewer_1").selection).toStrictEqual([]);
  });

  test("clear forgets the pending imports", async () => {
    const viewersStore = useViewersStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const importing = viewersStore.whilePendingImport("BRep", "corbi.og_brep", promise);

    viewersStore.clear();

    expect(viewersStore.pendingImports).toStrictEqual([]);

    resolve("done");
    await importing;
  });
});
