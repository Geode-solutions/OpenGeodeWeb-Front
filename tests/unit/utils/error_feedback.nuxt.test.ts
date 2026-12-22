// Third party imports
import { beforeEach, describe, expect, test } from "vitest";

// Local imports
import { reportError } from "@ogw_internal/utils/error_feedback";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

const BAD_REQUEST = 400;
const description = "No BRep object found in model.og_brep";

describe("reportError()", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("adds one error feedback", () => {
    const feedbackStore = useFeedbackStore();
    reportError("/test", { status: BAD_REQUEST, _data: { name: "Bad Request", description } });

    expect(feedbackStore.feedbacks).toHaveLength(1);
    expect(feedbackStore.feedbacks[0]).toMatchObject({
      type: "error",
      code: BAD_REQUEST,
      route: "/test",
      name: "Bad Request",
      description,
    });
  });
});
