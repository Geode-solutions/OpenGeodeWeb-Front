import { describe, expect, test } from "vitest";
import { disposeViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { useContentHold } from "@ogw_internal/stores/hybrid_viewer/content_hold";

describe("content hold", () => {
  test("a duplicated viewer waits until its content is added, or until it is closed", async () => {
    const contentHold = useContentHold("viewer_1");
    const ended: string[] = [];
    contentHold.hold();
    const waiting = (async (): Promise<void> => {
      await contentHold.untilReleased();
      ended.push("added");
    })();
    await Promise.resolve();

    expect(ended).toStrictEqual([]);

    contentHold.release();
    await waiting;

    expect(ended).toStrictEqual(["added"]);

    contentHold.hold();
    const closing = contentHold.untilReleased();
    disposeViewerScope("viewer_1");

    await expect(closing).resolves.toBeUndefined();
  });
});
