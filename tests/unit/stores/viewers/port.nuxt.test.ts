import { describe, expect, test, vi } from "vitest";
import {
  linkedViewersOf,
  propagateToLinked,
  viewerContentOf,
  viewerRecordOf,
} from "@ogw_internal/stores/viewers/viewers_port";
import { setupActivePinia } from "@ogw_tests/utils";
import { useViewersStore } from "@ogw_front/stores/viewers";

vi.setConfig({ testTimeout: 10_000 });

describe("viewers port", () => {
  test("the viewers store gives its links, viewers and contents to the port", async () => {
    setupActivePinia();
    const viewersStore = useViewersStore();
    viewersStore.viewers = [
      { id: "viewer_1", name: "Viewer 1", view_id: "1" },
      { id: "viewer_2", name: "Viewer 2", view_id: "2" },
    ];
    viewersStore.contents = { viewer_1: ["data_1"] };
    viewersStore.links = [{ id: "link_1", viewerIds: ["viewer_1", "viewer_2"] }];

    expect(linkedViewersOf("viewer_1")).toStrictEqual(["viewer_2"]);
    expect(viewerRecordOf("viewer_2")?.name).toBe("Viewer 2");
    expect(viewerContentOf("viewer_1")).toStrictEqual(["data_1"]);
    expect(viewerContentOf("viewer_2")).toStrictEqual([]);
    await expect(propagateToLinked("viewer_3")).resolves.toBeUndefined();
  });
});
