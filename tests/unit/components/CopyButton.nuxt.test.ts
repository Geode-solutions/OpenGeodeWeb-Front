// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";
import { mountSuspended } from "@nuxt/test-utils/runtime";

// Local imports
import CopyButton from "@ogw_front/components/CopyButton.vue";
import { vuetify } from "@ogw_tests/utils";

vi.setConfig({ testTimeout: 10_000 });

const TEXT = "00000000-8afd-4969-8000-000092a43747";

describe("copy button", () => {
  const writeText = vi.fn<(text: string) => Promise<void>>();

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });

  test("copies its text and shows it", async () => {
    const wrapper = await mountSuspended(CopyButton, {
      global: { plugins: [vuetify] },
      props: { text: TEXT, label: "Copy ID" },
    });
    // The clipboard permission is asked when the button is mounted
    await flushPromises();

    expect(wrapper.find(".ph-copy").exists()).toBe(true);
    expect(wrapper.get("button").attributes("aria-label")).toBe("Copy ID");

    await wrapper.get("button").trigger("click");
    await flushPromises();

    expect(writeText).toHaveBeenCalledExactlyOnceWith(TEXT);
    expect(wrapper.find(".ph-check").exists()).toBe(true);
    expect(wrapper.emitted("copied")).toHaveLength(1);
  });
});
