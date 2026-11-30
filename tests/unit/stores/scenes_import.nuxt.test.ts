// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { setupActivePinia } from "@ogw_tests/utils";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

describe("scenes store import state", () => {
  beforeEach(() => {
    setupActivePinia();
    useScenesStore().importStores({
      scenes: [{ id: "scene_1", name: "Scene 1", view_id: "view_scene_1" }],
      contents: { scene_1: [] },
      links: [],
      lastUsedSceneId: "scene_1",
      counter: 1,
    });
  });

  test("whilePendingImport lists the file until its conversion is done", async () => {
    const scenesStore = useScenesStore();
    const { promise, resolve } = Promise.withResolvers<string>();

    const importing = scenesStore.whilePendingImport("BRep", "/tmp/corbi.og_brep", promise);

    expect(scenesStore.pendingImports.map((pending) => pending.title)).toStrictEqual([
      "corbi.og_brep",
    ]);
    resolve("done");
    await expect(importing).resolves.toBe("done");
    expect(scenesStore.pendingImports).toStrictEqual([]);
  });

  test("a pending import is no longer selected once it is done", async () => {
    const scenesStore = useScenesStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const importing = scenesStore.whilePendingImport("BRep", "corbi.og_brep", promise);
    useTreeviewStore("scene_1").selection = scenesStore.pendingImports.map((pending) => pending.id);

    resolve("done");
    await importing;

    expect(useTreeviewStore("scene_1").selection).toStrictEqual([]);
  });

  test("clear forgets the pending imports", async () => {
    const scenesStore = useScenesStore();
    const { promise, resolve } = Promise.withResolvers<string>();
    const importing = scenesStore.whilePendingImport("BRep", "corbi.og_brep", promise);

    scenesStore.clear();

    expect(scenesStore.pendingImports).toStrictEqual([]);
    resolve("done");
    await importing;
  });
});
