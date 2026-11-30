import { type SetupContext, defineComponent, h } from "vue";
import { describe, expect, test, vi } from "vitest";
import { provideSceneId, useSceneId } from "@ogw_front/composables/scene_id";
import { mount } from "@vue/test-utils";

vi.setConfig({ testTimeout: 10_000 });

describe("scene id injection", () => {
  test("useSceneId throws outside a SceneView", () => {
    expect(() => useSceneId()).toThrow("useSceneId called outside a SceneView");
  });

  test("useSceneId reads the provided id", () => {
    let read = "";
    const Child = defineComponent({
      setup(): () => ReturnType<typeof h> {
        read = useSceneId();
        return () => h("div");
      },
    });
    const Parent = defineComponent({
      setup(
        _props: object,
        _context: SetupContext,
      ): () => ReturnType<typeof h> {
        provideSceneId("scene_2");
        return () => h(Child);
      },
    });
    mount(Parent);
    expect(read).toBe("scene_2");
  });
});
