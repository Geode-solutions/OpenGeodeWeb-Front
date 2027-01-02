import type { Count, Label, Message } from "@ogw_front/types/ui";
import type { Milliseconds, Timestamp } from "@ogw_front/types/time";
import type { MicroserviceId } from "@ogw_front/types/identifiers";
import type { Route } from "@ogw_front/types/server";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { summarizeParams } from "@ogw_front/utils/activity_params";

// Read-only journal of what the app is doing: microservice requests, server events, connection changes
const MAX_ENTRIES = 500;

type ActivityEntryKind = "http" | "ws" | "upload" | "event" | "connection";
type ActivityEntryStatus = "running" | "success" | "error" | "timeout" | "info";
// An entry of the activity journal, by the number it was logged with
type ActivityEntryId = number;
type ActivityOutcome =
  | { status: "success" }
  // A silent failure is listed, without calling for attention
  | { status: "error" | "timeout"; error: Message; is_silent?: boolean };

interface ActivityEntry {
  id: ActivityEntryId;
  source: MicroserviceId;
  kind: ActivityEntryKind;
  route: Route;
  status: ActivityEntryStatus;
  started_at: Timestamp;
  label?: Label;
  params?: string;
  // The viewer the request targets, when it targets one
  viewer_id?: ViewerId;
  duration_ms?: Milliseconds;
  error?: Message;
}

interface ActivityEntryInput {
  source: MicroserviceId;
  kind: ActivityEntryKind;
  route: Route;
  label?: Label;
  params?: unknown;
}

interface ActivityLogInput extends ActivityEntryInput {
  status: ActivityEntryStatus;
  started_at?: Timestamp;
  duration_ms?: Milliseconds;
  error?: Message;
  is_silent?: boolean;
}

// An error or a timeout: what the activity panel counts and shows in red
function isFailure(status: ActivityEntryStatus): boolean {
  return status === "error" || status === "timeout";
}

// The viewer requests name their viewer in their params
function paramsViewer(params: unknown): ViewerId | undefined {
  if (typeof params !== "object" || params === null || !("viewer_id" in params)) {
    return undefined;
  }
  const { viewer_id } = params;
  return typeof viewer_id === "string" ? viewer_id : undefined;
}

function createEntry(id: ActivityEntryId, input: ActivityLogInput): ActivityEntry {
  const { params, started_at, is_silent: _isSilent, ...fields } = input;
  const summary = summarizeParams(params);
  const viewer = paramsViewer(params);
  return {
    ...fields,
    id,
    started_at: started_at ?? Date.now(),
    ...(summary !== undefined && { params: summary }),
    ...(viewer !== undefined && { viewer_id: viewer }),
  };
}

// The errors not seen yet, counted in one place whether logged at once or failed later
function useUnseenErrors(): {
  unseen_errors: Ref<Count>;
  countFailure: (status: ActivityEntryStatus) => void;
  mark_errors_seen: () => void;
} {
  const unseen_errors = ref(0);
  function countFailure(status: ActivityEntryStatus): void {
    if (isFailure(status)) {
      unseen_errors.value += 1;
    }
  }
  function mark_errors_seen(): void {
    unseen_errors.value = 0;
  }
  return { unseen_errors, countFailure, mark_errors_seen };
}

const useActivityStore = defineStore("activity", () => {
  const entries = ref<ActivityEntry[]>([]);
  const { unseen_errors, countFailure, mark_errors_seen } = useUnseenErrors();
  let next_id = 0;

  const running = computed(() => entries.value.filter((entry) => entry.status === "running"));
  const error_count = computed(
    () => entries.value.filter((entry) => isFailure(entry.status)).length,
  );

  function log(input: ActivityLogInput): ActivityEntry {
    next_id += 1;
    const entry = createEntry(next_id, input);
    entries.value.push(entry);
    if (entries.value.length > MAX_ENTRIES) {
      entries.value.splice(0, entries.value.length - MAX_ENTRIES);
    }
    if (input.is_silent !== true) {
      countFailure(entry.status);
    }
    return entry;
  }

  function start_request(input: ActivityEntryInput): ActivityEntryId {
    return log({ ...input, status: "running" }).id;
  }

  function finish_request(entryId: ActivityEntryId, outcome: ActivityOutcome): void {
    const entry = entries.value.find((candidate) => candidate.id === entryId);
    if (entry === undefined) {
      return;
    }
    entry.duration_ms = Date.now() - entry.started_at;
    entry.status = outcome.status;
    if (outcome.status === "success") {
      return;
    }
    entry.error = outcome.error;
    if (outcome.is_silent !== true) {
      countFailure(outcome.status);
    }
  }

  // Empties the view only: running requests stay, they will still finish
  function clear(): void {
    entries.value = entries.value.filter((entry) => entry.status === "running");
    mark_errors_seen();
  }

  return {
    entries,
    unseen_errors,
    running,
    error_count,
    start_request,
    finish_request,
    log,
    clear,
    mark_errors_seen,
  };
});

export { MAX_ENTRIES, isFailure, useActivityStore };
export type {
  ActivityEntry,
  ActivityEntryId,
  ActivityEntryKind,
  ActivityEntryStatus,
  ActivityOutcome,
};
