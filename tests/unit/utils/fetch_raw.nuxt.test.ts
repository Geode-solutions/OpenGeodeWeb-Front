// The $fetch mock only stands in for the requests: its call signature is that of $fetch
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import { fetchRaw } from "@ogw_shared/utils/fetch_raw";

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

vi.setConfig({ testTimeout: 5000 });

const AUTHORIZATION = "Bearer instance-token";
const EVENT_STREAM = "text/event-stream";

// The headers of the last request sent
function sentHeaders(): unknown {
  return vi.mocked($fetch).mock.lastCall?.[1]?.headers;
}

describe("fetchRaw() expecting an event", () => {
  beforeEach(() => {
    vi.mocked($fetch).mockReset();
    vi.mocked($fetch).mockResolvedValue({});
  });

  test("asks for an event stream alone when no Accept header is given", async () => {
    await fetchRaw({
      route: "/events",
      headers: { Authorization: AUTHORIZATION },
      expectEvent: true,
    });

    expect(sentHeaders()).toStrictEqual({ Authorization: AUTHORIZATION, Accept: EVENT_STREAM });
  });

  test("asks for an event stream alone without headers", async () => {
    await fetchRaw({ route: "/events", expectEvent: true });

    expect(sentHeaders()).toStrictEqual({ Accept: EVENT_STREAM });
  });

  test("adds the event stream to the Accept header given", async () => {
    await fetchRaw({
      route: "/events",
      headers: { Accept: "application/json", Authorization: AUTHORIZATION },
      expectEvent: true,
    });

    expect(sentHeaders()).toStrictEqual({
      Accept: `application/json, ${EVENT_STREAM}`,
      Authorization: AUTHORIZATION,
    });
  });
});
