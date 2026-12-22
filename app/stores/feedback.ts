import type { Description, Label } from "@ogw_front/types/ui";
import type { Route, StatusCode } from "@ogw_front/types/server";
import { v4 as uuidv4 } from "uuid";

const MILLISECONDS_IN_SECOND = 1000;
const DEFAULT_FEEDBACKS_TIMEOUT_SECONDS = 10;
// Errors stay open until closed: the oldest ones leave when more come in
const MAX_OPEN_ERRORS = 5;
const DEFAULT_ERROR_NAME = "Error";
const DEFAULT_ERROR_DESCRIPTION = "An unexpected error occurred";

// A feedback shown to the user, by the uuid it is pushed with
type FeedbackId = string;

// The name of the error a feedback reports, such as "Error" or the exception name
type ErrorName = string;

type FeedbackType = "error" | "success" | "warning";

interface FeedbackAction {
  label: Label;
  onClick: () => void;
}

interface Feedback {
  id: FeedbackId;
  type: FeedbackType;
  code?: StatusCode;
  route?: Route;
  name?: ErrorName;
  description?: Description;
  // How many times an error came while its snackbar was open
  occurrences?: number;
  action?: FeedbackAction;
}

function isSameError(first: Omit<Feedback, "id">, second: Omit<Feedback, "id">): boolean {
  return (
    first.code === second.code &&
    first.route === second.route &&
    first.name === second.name &&
    first.description === second.description
  );
}

export const useFeedbackStore = defineStore("feedback", () => {
  const feedbacks = ref<Feedback[]>([]);
  const server_error = ref(false);
  const feedbacks_timeout_miliseconds = ref(
    DEFAULT_FEEDBACKS_TIMEOUT_SECONDS * MILLISECONDS_IN_SECOND,
  );

  function delete_feedback(feedbackId: FeedbackId): void {
    feedbacks.value = feedbacks.value.filter((feedback) => feedback.id !== feedbackId);
  }

  function push_feedback(feedback: Omit<Feedback, "id">): FeedbackId {
    const feedbackId = uuidv4();
    feedbacks.value.push({ id: feedbackId, ...feedback });
    return feedbackId;
  }

  function push_temporary_feedback(feedback: Omit<Feedback, "id">): void {
    const feedbackId = push_feedback(feedback);
    setTimeout(() => {
      delete_feedback(feedbackId);
    }, feedbacks_timeout_miliseconds.value);
  }

  function open_errors(): Feedback[] {
    return feedbacks.value.filter((feedback) => feedback.type === "error");
  }

  function add_error(
    code: StatusCode,
    route: Route,
    name: ErrorName,
    description: Description,
  ): void {
    const error = {
      type: "error" as const,
      code,
      route,
      name: name === "" ? DEFAULT_ERROR_NAME : name,
      // The snackbar only shows the description: never leave it empty
      description: [description, name].find((text) => text !== "") ?? DEFAULT_ERROR_DESCRIPTION,
    };
    const openError = open_errors().find((candidate) => isSameError(candidate, error));
    if (openError !== undefined) {
      openError.occurrences = (openError.occurrences ?? 1) + 1;
      return;
    }
    push_feedback({ ...error, occurrences: 1 });
    for (const { id } of open_errors().slice(0, -MAX_OPEN_ERRORS)) {
      delete_feedback(id);
    }
  }

  function add_success(description: Description, action?: FeedbackAction): void {
    push_temporary_feedback({
      type: "success",
      description,
      ...(action !== undefined && { action }),
    });
  }

  function add_warning(description: Description, action?: FeedbackAction): void {
    push_temporary_feedback({
      type: "warning",
      description,
      ...(action !== undefined && { action }),
    });
  }

  function set_server_error(value: boolean): void {
    server_error.value = value;
  }

  function delete_server_error(): void {
    set_server_error(false);
  }

  return {
    feedbacks,
    server_error,
    feedbacks_timeout_miliseconds,
    add_error,
    add_success,
    add_warning,
    delete_feedback,
    set_server_error,
    delete_server_error,
  };
});

export type { FeedbackAction, ErrorName, FeedbackId };
