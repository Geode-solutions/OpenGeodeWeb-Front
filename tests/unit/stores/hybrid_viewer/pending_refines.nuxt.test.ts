import { describe, expect, test, vi } from "vitest";
import { usePendingRefines } from "@ogw_internal/stores/hybrid_viewer/pending_refines";

vi.setConfig({ testTimeout: 10_000 });

describe("pending refines", () => {
  test("a refine counts while it runs", async () => {
    const { pendingRefines, trackRefine } = usePendingRefines("viewer_1");
    const first = Promise.withResolvers<undefined>();
    const second = Promise.withResolvers<undefined>();

    const firstRefine = trackRefine(async () => {
      await first.promise;
    });
    const secondRefine = trackRefine(async () => {
      await second.promise;
    });

    expect(pendingRefines.value).toBe(2);

    first.resolve(undefined);
    await firstRefine;

    expect(pendingRefines.value).toBe(1);

    second.resolve(undefined);
    await secondRefine;

    expect(pendingRefines.value).toBe(0);
  });

  test("a failed refine stops counting", async () => {
    const { pendingRefines, trackRefine } = usePendingRefines("viewer_1");
    const refine = Promise.withResolvers<undefined>();

    const failedRefine = trackRefine(async () => {
      await refine.promise;
    });

    expect(pendingRefines.value).toBe(1);

    refine.reject(new Error("detail failed"));

    await expect(failedRefine).rejects.toThrow("detail failed");
    expect(pendingRefines.value).toBe(0);
  });

  test("a refine returns the result of its work", async () => {
    const { trackRefine } = usePendingRefines("viewer_1");

    const refined = trackRefine(async () => {
      const detail = await Promise.resolve("detail");
      return detail;
    });

    await expect(refined).resolves.toBe("detail");
  });
});
