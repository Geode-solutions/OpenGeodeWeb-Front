import { afterEach, describe, expect, test, vi } from "vitest";
import { disposeSceneScope, runInSceneScope } from "@ogw_internal/stores/scenes/scene_scope";
import { nextTick, ref, watch } from "vue";

vi.setConfig({ testTimeout: 10_000 });

function createInstance(): object {
  return {};
}

describe("scene scope", () => {
  afterEach(() => {
    disposeSceneScope("viewer_1");
    disposeSceneScope("viewer_2");
  });

  test("runInSceneScope returns one instance per scene", () => {
    const first = runInSceneScope("viewer_1", "slice", createInstance);

    expect(runInSceneScope("viewer_1", "slice", createInstance)).toBe(first);
    expect(runInSceneScope("viewer_2", "slice", createInstance)).not.toBe(first);
  });

  test("disposeSceneScope recreates the instance", async () => {
    const source = ref(0);
    const spy = vi.fn<() => void>();
    const first = runInSceneScope("viewer_1", "slice", () => {
      watch(source, spy);
      return {};
    });
    disposeSceneScope("viewer_1");

    expect(runInSceneScope("viewer_1", "slice", createInstance)).not.toBe(first);

    source.value += 1;
    await nextTick();

    expect(spy).not.toHaveBeenCalled();
  });
});
