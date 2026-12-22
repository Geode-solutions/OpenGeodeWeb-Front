import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest";

// Local imports
import { assertIsDefined } from "@ogw_tests/unit/helpers/type_assertions";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

const ERROR_400 = 400;
const ERROR_500 = 500;

function openDescriptions(): (string | undefined)[] {
  return useFeedbackStore().feedbacks.map((feedback) => feedback.description);
}

describe("feedback store", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("state", () => {
    test("initial state", () => {
      const feedbackStore = useFeedbackStore();

      expectTypeOf(feedbackStore.feedbacks).toEqualTypeOf([]);
      expectTypeOf(feedbackStore.server_error).toBeBoolean();
    });
  });

  describe("actions", () => {
    describe("add_error", () => {
      test("add_error", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");

        expect(feedbackStore.feedbacks).toHaveLength(1);

        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);

        expect(feedback.type).toBe("error");
      });

      test("stays open while the other feedbacks time out", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");
        feedbackStore.add_success("test success");
        feedbackStore.add_warning("test warning");

        expect(openDescriptions()).toStrictEqual([
          "test description",
          "test success",
          "test warning",
        ]);

        vi.runAllTimers();

        expect(openDescriptions()).toStrictEqual(["test description"]);
      });

      test("an identical open error is not added twice", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");
        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");

        expect(openDescriptions()).toStrictEqual(["test description"]);
      });

      test("an identical open error counts its occurrences", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "name", "repeated");
        feedbackStore.add_error(ERROR_500, "/test", "name", "other");
        feedbackStore.add_error(ERROR_500, "/test", "name", "repeated");
        feedbackStore.add_error(ERROR_500, "/test", "name", "repeated");

        expect(
          feedbackStore.feedbacks.map(({ description, occurrences }) => [description, occurrences]),
        ).toStrictEqual([
          ["repeated", 3],
          ["other", 1],
        ]);
      });

      test("an identical open error without name nor description is not added twice", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "", "");
        feedbackStore.add_error(ERROR_500, "/test", "", "");

        expect(feedbackStore.feedbacks).toHaveLength(1);
      });

      test.each([
        { field: "code", code: ERROR_400 },
        { field: "route", route: "/other" },
        { field: "name", name: "other" },
        { field: "description", description: "other" },
      ])(
        "an error with another $field is added",
        ({ code = ERROR_500, route = "/test", name = "name", description = "description" }) => {
          const feedbackStore = useFeedbackStore();
          feedbackStore.add_error(ERROR_500, "/test", "name", "description");
          feedbackStore.add_error(code, route, name, description);

          expect(feedbackStore.feedbacks).toHaveLength(2);
        },
      );

      test("a closed error is shown again when it happens again", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");
        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);
        feedbackStore.delete_feedback(feedback.id);

        expect(feedbackStore.feedbacks).toHaveLength(0);

        feedbackStore.add_error(ERROR_500, "/test", "test message", "test description");

        expect(openDescriptions()).toStrictEqual(["test description"]);
      });

      test("a sixth error drops the oldest error only", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_warning("test warning");
        for (const description of ["1", "2", "3", "4", "5", "6"]) {
          feedbackStore.add_error(ERROR_500, "/test", "test message", description);
        }

        expect(openDescriptions()).toStrictEqual(["test warning", "2", "3", "4", "5", "6"]);
      });
    });

    describe("add_success", () => {
      test("add_success", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.feedbacks_timeout_miliseconds = 500;
        feedbackStore.add_success("test description");

        expect(feedbackStore.feedbacks).toHaveLength(1);

        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);

        expect(feedback.type).toBe("success");

        vi.runAllTimers();

        expect(feedbackStore.feedbacks).toHaveLength(0);
      });
    });

    describe("add_warning", () => {
      test("add_warning", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.feedbacks_timeout_miliseconds = 500;
        feedbackStore.add_warning("test warning description");

        expect(feedbackStore.feedbacks).toHaveLength(1);

        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);

        expect(feedback.type).toBe("warning");

        vi.runAllTimers();

        expect(feedbackStore.feedbacks).toHaveLength(0);
      });

      test("stores the action when given", () => {
        const feedbackStore = useFeedbackStore();
        const onClick = vi.fn<() => void>();
        feedbackStore.add_warning("test description", { label: "Edit CRS", onClick });
        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);

        expect(feedback.action?.label).toBe("Edit CRS");

        feedback.action?.onClick();

        expect(onClick).toHaveBeenCalledExactlyOnceWith();
      });

      test("has no action by default", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_warning("test description");
        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);

        expect(feedback).not.toHaveProperty("action");
      });
    });

    describe("delete_feedback", () => {
      test("delete_feedback", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.add_success("test description");

        expect(feedbackStore.feedbacks).toHaveLength(1);

        const [feedback] = feedbackStore.feedbacks;
        assertIsDefined(feedback);
        feedbackStore.delete_feedback(feedback.id);

        expect(feedbackStore.feedbacks).toHaveLength(0);
      });
    });

    describe("set_server_error", () => {
      test("set_server_error", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.set_server_error(true);

        expect(feedbackStore.server_error).toBe(true);

        feedbackStore.set_server_error(false);

        expect(feedbackStore.server_error).toBe(false);
      });
    });

    describe("delete_server_error", () => {
      test("delete_server_error", () => {
        const feedbackStore = useFeedbackStore();
        feedbackStore.set_server_error(true);
        feedbackStore.delete_server_error();

        expect(feedbackStore.server_error).toBe(false);
      });
    });
  });
});
