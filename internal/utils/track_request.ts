import {
  type ActivityEntryKind,
  type ActivityOutcome,
  useActivityStore,
} from "@ogw_front/stores/activity";
import type { Label } from "@ogw_front/types/ui";
import type { Route } from "@ogw_front/types/server";
import type { StoreId } from "@ogw_front/types/identifiers";
import { TimeoutError } from "p-timeout";
import { toErrorResponse } from "@ogw_shared/utils/error_response";

interface TrackedRequest {
  source: StoreId;
  kind: ActivityEntryKind;
  route: Route;
  label?: Label;
  params?: unknown;
  // False for the requests repeated in the background (pings): only their failures are logged
  log_success?: boolean;
  // The errors that do not call for the attention of the user: listed, but not counted as unseen
  is_silent_error?: ((error: unknown) => boolean) | undefined;
}

const GENERIC_ERROR_NAME = "Error";

function failureOf(error: unknown): ActivityOutcome {
  const { name, description } = toErrorResponse(error);
  const isNamed =
    name === GENERIC_ERROR_NAME || description === name || description.startsWith(`${name}: `);
  const message = isNamed ? description : `${name}: ${description}`;
  return { status: error instanceof TimeoutError ? "timeout" : "error", error: message };
}

type FollowRequest = <Result>(pending: Promise<Result>) => Promise<Result>;

// Opens the activity entry of a microservice request: call it before sending, then follow the request until it settles
function trackRequest({
  log_success = true,
  is_silent_error = (): boolean => false,
  ...request
}: TrackedRequest): FollowRequest {
  const activityStore = useActivityStore();
  const started_at = Date.now();
  let entryId: number | undefined = undefined;
  if (log_success) {
    entryId = activityStore.start_request(request);
  }

  return async <Result>(pending: Promise<Result>): Promise<Result> => {
    try {
      const result = await pending;
      if (entryId !== undefined) {
        activityStore.finish_request(entryId, { status: "success" });
      }
      return result;
    } catch (error) {
      const outcome = { ...failureOf(error), is_silent: is_silent_error(error) };
      if (entryId === undefined) {
        activityStore.log({
          ...request,
          ...outcome,
          started_at,
          duration_ms: Date.now() - started_at,
        });
      } else {
        activityStore.finish_request(entryId, outcome);
      }
      throw error;
    }
  };
}

export { trackRequest };
