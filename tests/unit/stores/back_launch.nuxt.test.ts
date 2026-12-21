// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { $fetch } from "ofetch";

// Local imports
import { respondWithSuccess } from "@ogw_tests/unit/helpers/fetch_response";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useInfraStore } from "@ogw_front/stores/infra";

vi.mock(import("ofetch"), () => ({
  $fetch: Object.assign(vi.fn(), {
    raw: vi.fn(),
    native: vi.fn(),
    create: vi.fn(),
  }),
}));

const BACK_PORT = 5001;
const INSTANCE_TOKEN = "instance-token";

describe("back store launch", () => {
  beforeEach(() => {
    setupActivePinia();
    vi.mocked($fetch).mockReset();
  });

  test("back launch stores the token from the run_back reply", async () => {
    vi.mocked($fetch).mockImplementation(async (request, options) => {
      const data = { port: BACK_PORT, token: INSTANCE_TOKEN };
      await respondWithSuccess(options, request, data);
      return data;
    });

    await useBackStore().launch({ projectFolderPath: "/project" });

    expect(useBackStore().default_local_port).toBe(String(BACK_PORT));
    expect(useInfraStore().microservices_token).toBe(INSTANCE_TOKEN);
  });
});
