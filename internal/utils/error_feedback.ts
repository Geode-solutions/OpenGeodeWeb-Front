import type { Route } from "@ogw_front/types/server";
import { TimeoutError } from "p-timeout";
import { toErrorResponse } from "@ogw_shared/utils/error_response";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// The single entry point to show a microservice error to the user
function reportError(route: Route, value: unknown): void {
  const { code, name, description } = toErrorResponse(value);
  useFeedbackStore().add_error(code, route, name, description);
}

// A timeout rejects without going through the request handlers: report it as well
async function reportTimeout<Result>(route: Route, request: Promise<Result>): Promise<Result> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof TimeoutError) {
      reportError(route, error);
    }
    throw error;
  }
}

export { reportError, reportTimeout };
