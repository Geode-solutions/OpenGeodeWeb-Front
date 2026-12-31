// Third party imports
import * as components from "vuetify/components";
import { describe, expect, test, vi } from "vitest";
import { mount } from "@vue/test-utils";

// Local imports
import { findButton, mountSnackers } from "@ogw_tests/unit/helpers/feedback_snackers";
import { setupActivePinia, vuetify } from "@ogw_tests/utils";
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

vi.stubGlobal("visualViewport", new EventTarget());

describe("feedback snackers", () => {
  test("delete feedback", async () => {
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    feedbackStore.$patch({
      feedbacks: [
        {
          type: "error",
          code: 500,
          route: "/test",
          name: "test message",
          description: "test description",
        },
      ],
    });

    const wrapper = mountSnackers(pinia);

    expect(feedbackStore.feedbacks).toHaveLength(1);

    const v_btn = wrapper.findComponent(components.VBtn);
    await v_btn.trigger("click");

    expect(feedbackStore.feedbacks).toHaveLength(0);
  });

  test("no action button without action", () => {
    const pinia = setupActivePinia();
    useFeedbackStore().$patch({
      feedbacks: [{ id: "1", type: "warning", description: "test description" }],
    });

    const wrapper = mountSnackers(pinia);

    expect(findButton(wrapper, "feedbackCloseBtn")).toBeDefined();
    expect(findButton(wrapper, "feedbackActionBtn")).toBeUndefined();
  });

  test("the close button has an accessible name", () => {
    const pinia = setupActivePinia();
    useFeedbackStore().$patch({
      feedbacks: [{ id: "1", type: "warning", description: "test description" }],
    });

    const wrapper = mountSnackers(pinia);

    expect(findButton(wrapper, "feedbackCloseBtn")?.attributes("aria-label")).toBe("Close");
  });

  test("action button runs the action then removes the feedback", async () => {
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    const onClick = vi.fn<() => void>();
    feedbackStore.$patch({
      feedbacks: [
        {
          id: "1",
          type: "warning",
          description: "test description",
          action: { label: "Edit CRS", onClick },
        },
      ],
    });

    const wrapper = mountSnackers(pinia);
    await findButton(wrapper, "feedbackActionBtn")?.trigger("click");

    expect(onClick).toHaveBeenCalledExactlyOnceWith();
    expect(feedbackStore.feedbacks).toHaveLength(0);
  });

  test("a failing action still removes the feedback", async () => {
    const pinia = setupActivePinia();
    const feedbackStore = useFeedbackStore();
    const onClick = vi.fn<() => void>().mockImplementation(() => {
      throw new Error("action failed");
    });
    feedbackStore.$patch({
      feedbacks: [
        {
          id: "1",
          type: "warning",
          description: "test description",
          action: { label: "Edit CRS", onClick },
        },
      ],
    });
    const errorHandler = vi.fn<() => void>();

    const wrapper = mount(
      { template: "<v-layout><FeedBackSnackers/></v-layout>" },
      {
        global: {
          components: { FeedBackSnackers },
          plugins: [vuetify, pinia],
          config: { errorHandler },
        },
      },
    );
    await findButton(wrapper, "feedbackActionBtn")?.trigger("click");

    expect(errorHandler).toHaveBeenCalledExactlyOnceWith(
      expect.any(Error),
      expect.anything(),
      expect.any(String),
    );
    expect(feedbackStore.feedbacks).toHaveLength(0);
  });
});

describe("feedback snackers description", () => {
  test.each(["error", "warning", "success"] as const)(
    "a long %s wraps, and its snackbar grows with it",
    (type) => {
      const pinia = setupActivePinia();
      useFeedbackStore().$patch({ feedbacks: [{ id: "1", type, description: "test message" }] });

      const wrapper = mountSnackers(pinia);
      const description = wrapper
        .findAllComponents(components.VCol)
        .find((column) => column.attributes("data-testid") === "feedbackDescription");

      expect(description?.text()).toBe("test message");
      expect(description?.classes()).toContain("description");
      expect(description?.classes()).not.toContain("text-no-wrap");
      expect(wrapper.findComponent(components.VSnackbar).props("height")).toBeUndefined();
    },
  );

  test("only a repeated error shows its number of occurrences", () => {
    const pinia = setupActivePinia();
    useFeedbackStore().$patch({
      feedbacks: [
        { id: "1", type: "error", description: "once", occurrences: 1 },
        { id: "2", type: "error", description: "repeated", occurrences: 3 },
      ],
    });

    const wrapper = mountSnackers(pinia);
    const counts = wrapper
      .findAllComponents(components.VCol)
      .flatMap((column) => column.findAll("[data-testid='feedbackOccurrences']"));

    expect(counts.map((count) => count.text())).toStrictEqual(["×3"]);
  });
});
