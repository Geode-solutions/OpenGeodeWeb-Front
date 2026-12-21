// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import { initWebSocketClient } from "@ogw_internal/utils/ws_client";
import { respondWithSuccess } from "@ogw_tests/unit/helpers/fetch_response";
import { setupActivePinia } from "@ogw_tests/utils";
import { stubNavigatorLocks } from "@ogw_tests/unit/helpers/viewer_environment";
import { useInfraStore } from "@ogw_front/stores/infra";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

vi.mock(import("@ogw_internal/utils/ws_client"), () => ({
  initWebSocketClient: vi.fn<typeof initWebSocketClient>(),
}));

const VIEWER_PORT = 1234;
const INSTANCE_TOKEN = "instance-token";

stubNavigatorLocks();

describe("viewer store instance token", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.mocked($fetch).mockReset();
    vi.mocked(initWebSocketClient).mockReset();
  });

  test("viewer launch stores the token from the run_viewer reply", async () => {
    vi.mocked($fetch).mockImplementation(async (request, options) => {
      const data = { port: VIEWER_PORT, token: INSTANCE_TOKEN };
      await respondWithSuccess(options, request, data);
      return data;
    });

    await useViewerStore().launch({ projectFolderPath: "/project" });

    expect(useViewerStore().default_local_port).toBe(String(VIEWER_PORT));
    expect(useInfraStore().microservices_token).toBe(INSTANCE_TOKEN);
  });

  test("viewer ws_connect passes the token as secret", async () => {
    useInfraStore().set_microservices_token(INSTANCE_TOKEN);
    // The test stops at the connection: what follows it needs a real viewer
    vi.mocked(initWebSocketClient).mockRejectedValue(new Error("no viewer"));

    await expect(useViewerStore().ws_connect()).rejects.toThrow("no viewer");

    expect(initWebSocketClient).toHaveBeenCalledWith(
      useViewerStore().base_url,
      expect.anything(),
      expect.objectContaining({ secret: INSTANCE_TOKEN }),
    );
  });
});
