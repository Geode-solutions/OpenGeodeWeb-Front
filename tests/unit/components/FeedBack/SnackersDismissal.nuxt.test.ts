// Third party imports
import * as components from "vuetify/components";
import { describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import { mountSnackers } from "@ogw_tests/unit/helpers/feedback_snackers";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

const ERROR_500 = 500;

vi.stubGlobal("visualViewport", new EventTarget());

// Vuetify asks to close a snackbar itself, e.g. on a swipe
async function dismissFirst(wrapper: ReturnType<typeof mountSnackers>): Promise<void> {
  wrapper.findComponent(components.VSnackbar).vm.$emit("update:modelValue", false);
  await flushPromises();
}

function openSnackbars(wrapper: ReturnType<typeof mountSnackers>): string[] {
  return wrapper
    .findAllComponents(components.VSnackbar)
    .filter((snackbar) => snackbar.props("modelValue") === true)
    .map((snackbar) => snackbar.findComponent(components.VRow).text());
}

// Vuetify updates which overlay is on top, the one Escape closes, in a timeout
async function waitForOverlayStack(): Promise<void> {
  await flushPromises();
  // oxlint-disable-next-line promise/avoid-new
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

// The content of an overlay is teleported: its z-index is on the root of the overlay around it
function overlayZIndex(contentEl: HTMLElement | undefined): number {
  return Number(contentEl?.closest<HTMLElement>(".v-overlay")?.style.zIndex);
}

describe("feedback snackers dismissal", () => {
  test("dismissing a snackbar leaves the others open", async () => {
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    feedbackStore.add_error(ERROR_500, "/test", "test message", "first error");
    feedbackStore.add_error(ERROR_500, "/test", "test message", "second error");

    const wrapper = mountSnackers(pinia);
    await dismissFirst(wrapper);

    expect(feedbackStore.feedbacks.map(({ description }) => description)).toStrictEqual([
      "second error",
    ]);
    expect(openSnackbars(wrapper)).toStrictEqual([expect.stringContaining("second error")]);
  });

  test("a dismissed error is shown again when it happens again", async () => {
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    feedbackStore.add_error(ERROR_500, "/test", "test message", "test error");

    const wrapper = mountSnackers(pinia);
    await dismissFirst(wrapper);

    expect(openSnackbars(wrapper)).toStrictEqual([]);

    feedbackStore.add_error(ERROR_500, "/test", "test message", "test error");
    await flushPromises();

    expect(openSnackbars(wrapper)).toStrictEqual([expect.stringContaining("test error")]);
  });

  test("scrolling the description of an error by touch keeps it open", async () => {
    const pinia = setupActivePinia();
    useFeedbackStore().add_error(ERROR_500, "/test", "test message", "test error");

    const wrapper = mountSnackers(pinia);
    const [, description] = wrapper.findAllComponents(components.VCol);
    await description?.trigger("touchstart", { touches: [{ clientY: 200 }] });
    await description?.trigger("touchend", {
      changedTouches: [{ clientY: 100 }],
    });

    expect(description?.text()).toBe("test error");
    expect(openSnackbars(wrapper)).toStrictEqual([expect.stringContaining("test error")]);
  });

  test("the Escape key closes the dialog opened before an error, not the error", async () => {
    const pinia = setupActivePinia();
    const wrapper = mount(
      {
        data: () => ({ isDialogOpen: true }),
        template: `<v-layout>
          <v-dialog v-model="isDialogOpen">dialog</v-dialog>
          <FeedBackSnackers />
        </v-layout>`,
      },
      { global: { components: { FeedBackSnackers }, plugins: [vuetify, pinia] } },
    );
    const dialog = wrapper.findComponent(components.VDialog);
    await flushPromises();
    useFeedbackStore().add_error(ERROR_500, "/test", "test message", "test error");
    await waitForOverlayStack();

    expect(dialog.props("modelValue")).toBe(true);
    expect(overlayZIndex(wrapper.findComponent(components.VSnackbar).vm.contentEl)).toBeGreaterThan(
      overlayZIndex(dialog.vm.contentEl),
    );

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await flushPromises();

    expect(dialog.props("modelValue")).toBe(false);
    expect(openSnackbars(wrapper)).toStrictEqual([expect.stringContaining("test error")]);
  });
});
