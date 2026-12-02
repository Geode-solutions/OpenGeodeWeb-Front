import { type SetupContext, defineComponent, h } from "vue";
import { describe, expect, test, vi } from "vitest";
import { provideViewerId, useViewerId } from "@ogw_front/composables/viewer_id";
import { mount } from "@vue/test-utils";

vi.setConfig({ testTimeout: 10_000 });

describe("viewer id injection", () => {
  test("useViewerId throws outside a ViewerView", () => {
    expect(() => useViewerId()).toThrow("useViewerId called outside a ViewerView");
  });

  test("useViewerId reads the provided id", () => {
    let read = "";
    const Child = defineComponent({
      setup(): () => ReturnType<typeof h> {
        read = useViewerId();
        return () => h("div");
      },
    });
    const Parent = defineComponent({
      setup(_props: object, _context: SetupContext): () => ReturnType<typeof h> {
        provideViewerId("viewer_2");
        return () => h(Child);
      },
    });
    mount(Parent);

    expect(read).toBe("viewer_2");
  });
});
