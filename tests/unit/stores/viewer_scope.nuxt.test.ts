import { afterEach, describe, expect, test, vi } from "vitest";
import { disposeViewerScope, runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import { nextTick, ref, watch } from "vue";

vi.setConfig({ testTimeout: 10_000 });

function createInstance(): object {
  return {};
}

describe("viewer scope", () => {
  afterEach(() => {
    disposeViewerScope("viewer_1");
    disposeViewerScope("viewer_2");
  });

  test("runInViewerScope returns one instance per viewer", () => {
    const first = runInViewerScope("viewer_1", "slice", createInstance);

    expect(runInViewerScope("viewer_1", "slice", createInstance)).toBe(first);
    expect(runInViewerScope("viewer_2", "slice", createInstance)).not.toBe(first);
  });

  test("disposeViewerScope recreates the instance", async () => {
    const source = ref(0);
    const spy = vi.fn<() => void>();
    const first = runInViewerScope("viewer_1", "slice", () => {
      watch(source, spy);
      return {};
    });
    disposeViewerScope("viewer_1");

    expect(runInViewerScope("viewer_1", "slice", createInstance)).not.toBe(first);

    source.value += 1;
    await nextTick();

    expect(spy).not.toHaveBeenCalled();
  });
});
