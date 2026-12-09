// Third party imports
import type { Mock } from "vitest";

type ViewerRequest = (request: { params: Record<string, unknown> }) => Promise<void>;

function lastVisibility(request: Mock<ViewerRequest>): unknown {
  return request.mock.calls.at(-1)?.[0].params.visibility;
}

export { lastVisibility };
