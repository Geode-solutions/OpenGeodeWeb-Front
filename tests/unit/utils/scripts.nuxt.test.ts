// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter, which the ofetch module mock below cannot name without importing the module it replaces.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import {
  getIsAppReady,
  setAppBaseUrl,
  setBackBaseUrl,
  setIsAppReady,
  setViewerBaseUrl,
} from "@ogw_shared/scripts";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

const APP_URL = "http://localhost:3000";
const OTHER_URL = "http://localhost:5000";
const HEADERS = { Authorization: "Bearer instance-token" };

describe("app server scripts", () => {
  beforeEach(() => {
    vi.mocked($fetch).mockReset();
    vi.mocked($fetch).mockResolvedValue({});
  });

  test("every request carries the given headers", async () => {
    await getIsAppReady(APP_URL, HEADERS);
    await setAppBaseUrl(APP_URL, HEADERS);
    await setBackBaseUrl(APP_URL, OTHER_URL, HEADERS);
    await setViewerBaseUrl(APP_URL, OTHER_URL, HEADERS);
    await setIsAppReady(APP_URL, true, HEADERS);

    const sent = vi.mocked($fetch).mock.calls.map(([route, options]) => [route, options?.headers]);

    expect(sent).toStrictEqual([
      ["api/microservice/app/get_is_app_ready", HEADERS],
      ["api/microservice/app/set_app_base_url", HEADERS],
      ["api/microservice/app/set_back_base_url", HEADERS],
      ["api/microservice/app/set_viewer_base_url", HEADERS],
      ["api/microservice/app/set_is_app_ready", HEADERS],
    ]);
  });
});
