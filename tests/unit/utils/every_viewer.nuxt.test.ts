import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  firstViewerId,
  inEveryViewer,
  requireFirstViewerId,
  requireInEveryViewer,
} from "@ogw_front/utils/every_viewer";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

describe("every viewer", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  describe("with no viewer open", () => {
    test("inEveryViewer does nothing", async () => {
      const run = vi.fn<(viewerId: string) => Promise<string>>();

      await expect(inEveryViewer(run)).resolves.toBeUndefined();
      expect(run).not.toHaveBeenCalled();
    });

    test("firstViewerId is undefined", () => {
      expect(firstViewerId()).toBeUndefined();
    });

    test("the require variants throw", async () => {
      expect(() => requireFirstViewerId()).toThrow("No viewer is open");
      await expect(requireInEveryViewer(vi.fn<() => Promise<string>>())).rejects.toThrow(
        "No viewer is open",
      );
    });
  });

  test("inEveryViewer runs in every viewer and returns the result of the first", async () => {
    useViewersStore().viewers = [
      { id: "viewer_1", name: "Viewer 1", view_id: "1" },
      { id: "viewer_2", name: "Viewer 2", view_id: "2" },
    ];
    const run = vi.fn<(viewerId: string) => Promise<string>>(async (viewerId) => {
      await Promise.resolve();
      return `done ${viewerId}`;
    });

    await expect(inEveryViewer(run)).resolves.toBe("done viewer_1");
    expect(run).toHaveBeenCalledTimes(2);
    expect(firstViewerId()).toBe("viewer_1");
  });
});
