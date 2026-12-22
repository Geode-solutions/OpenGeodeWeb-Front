// Third party imports
import * as components from "vuetify/components";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

// Local imports
import { mockAs, setupActivePinia, vuetify } from "@ogw_tests/utils";
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import { mountSnackers } from "@ogw_tests/unit/helpers/feedback_snackers";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

const FEEDBACKS = [
  { id: "1", type: "success" as const, description: "test success" },
  { id: "2", type: "warning" as const, description: "test warning" },
  { id: "3", type: "error" as const, description: "test error" },
];

// One per observer: the layout has its own
const observers: { onResize: () => void; elements: Set<HTMLElement> }[] = [];

function fakeResizeObserver(onResize: () => void): Record<string, unknown> {
  const elements = new Set<HTMLElement>();
  observers.push({ onResize, elements });
  return {
    observe: (element: HTMLElement): void => {
      elements.add(element);
    },
    unobserve: (element: HTMLElement): void => {
      elements.delete(element);
    },
    disconnect: (): void => {
      elements.clear();
    },
  };
}

function observedFeedbackIds(): (string | undefined)[] {
  return observers
    .flatMap(({ elements }) => [...elements])
    .map((element) => element.dataset.feedbackId)
    .filter((id) => id !== undefined);
}

async function resizeSnackbars(): Promise<void> {
  await flushPromises();
  for (const { onResize, elements } of observers) {
    if ([...elements].some((element) => element.dataset.feedbackId !== undefined)) {
      onResize();
    }
  }
  await flushPromises();
}

// The bottom margin of each snackbar, from the oldest at the top of the stack to the newest at its bottom
function bottomMargins(wrapper: ReturnType<typeof mountSnackers>): string[] {
  return wrapper
    .findAllComponents(components.VSnackbar)
    .map((snackbar) => mockAs<{ rootEl: HTMLElement }>(snackbar.vm).rootEl.style.marginBottom);
}

function mockHeights(heights: Record<string, number>): void {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function height(
    this: HTMLElement,
  ) {
    return heights[this.dataset.feedbackId ?? ""] ?? 0;
  });
}

describe("feedback snackers stacking", () => {
  beforeEach(() => {
    vi.stubGlobal("visualViewport", new EventTarget());
  });

  afterEach(() => {
    observers.length = 0;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("offsets each snackbar by the measured heights of the newer ones", async () => {
    const heights: Record<string, number> = { "1": 48, "2": 48, "3": 120 };
    vi.stubGlobal("ResizeObserver", fakeResizeObserver);
    mockHeights(heights);
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    feedbackStore.$patch({ feedbacks: FEEDBACKS });

    const wrapper = mountSnackers(pinia);
    await resizeSnackbars();

    expect(observedFeedbackIds()).toStrictEqual(["1", "2", "3"]);
    expect(bottomMargins(wrapper)).toStrictEqual(["192px", "136px", "8px"]);

    // The narrower window wraps the error further
    heights["3"] = 140;
    await resizeSnackbars();

    expect(bottomMargins(wrapper)).toStrictEqual(["212px", "156px", "8px"]);

    feedbackStore.delete_feedback("3");
    await resizeSnackbars();

    expect(observedFeedbackIds()).toStrictEqual(["1", "2"]);
    expect(bottomMargins(wrapper)).toStrictEqual(["64px", "8px"]);
  });

  test("stacks single line snackbars when their heights are unknown", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    Reflect.deleteProperty(globalThis, "ResizeObserver");
    const pinia = setupActivePinia();
    useFeedbackStore().$patch({ feedbacks: FEEDBACKS });

    // Without the layout of mountSnackers, which needs a ResizeObserver
    const wrapper = mount(FeedBackSnackers, {
      global: { plugins: [vuetify, pinia] },
    });
    await flushPromises();

    expect(bottomMargins(wrapper)).toStrictEqual(["120px", "64px", "8px"]);
  });

  test("stacks single line snackbars when they have no layout", async () => {
    vi.stubGlobal("ResizeObserver", fakeResizeObserver);
    const pinia = setupActivePinia();
    useFeedbackStore().$patch({ feedbacks: FEEDBACKS });

    const wrapper = mountSnackers(pinia);
    await resizeSnackbars();

    expect(bottomMargins(wrapper)).toStrictEqual(["120px", "64px", "8px"]);
  });
});
