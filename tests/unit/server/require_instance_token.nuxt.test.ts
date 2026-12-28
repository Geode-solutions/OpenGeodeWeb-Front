// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

// Local imports
import { NEXT_HANDLER_BODY, getThroughMiddleware } from "@ogw_tests/unit/helpers/server_middleware";
import {
  getMicroservicesToken,
  hasMicroservicesToken,
} from "@geode/opengeodeweb-front/server/utils/microservices_token.ts";
import { appMode } from "@ogw_shared/app_mode";
import requireInstanceToken from "@geode/opengeodeweb-front/server/middleware/require_instance_token.ts";

vi.setConfig({ testTimeout: 10_000 });

const { runtimeConfig } = vi.hoisted(() => ({ runtimeConfig: { public: { MODE: "" } } }));
vi.mock(import("nitropack/runtime") as Promise<unknown>, () => ({
  useRuntimeConfig: (): typeof runtimeConfig => runtimeConfig,
}));

const SUCCESS = 200;
const UNAUTHORIZED = 401;
const TOKEN_ENV = "OGW_MICROSERVICES_TOKEN";
const ENV_TOKEN = "env-token";
const ROUTE = "/api/anything";
const REFUSED = {
  status: UNAUTHORIZED,
  authenticate: "Bearer",
  body: {
    code: UNAUTHORIZED,
    name: "Unauthorized",
    description:
      'Missing or wrong instance token: send it in the header "Authorization: Bearer <token>"',
  },
};
const LET_THROUGH = { status: SUCCESS, authenticate: undefined, body: NEXT_HANDLER_BODY };

async function answer(headers?: Record<string, string>): ReturnType<typeof getThroughMiddleware> {
  const response = await getThroughMiddleware(requireInstanceToken, ROUTE, { headers });
  return response;
}

describe("the require_instance_token server middleware", () => {
  beforeEach(() => {
    runtimeConfig.public.MODE = appMode.CLOUD_SERVER;
    vi.stubEnv(TOKEN_ENV, ENV_TOKEN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test("refuses a request without an Authorization header", async () => {
    await expect(answer()).resolves.toStrictEqual(REFUSED);
  });

  test.each([
    { method: "GET", route: "/" },
    { method: "GET", route: "/mcp" },
    { method: "GET", route: "/api/microservice/app/set_app_base_url" },
    { method: "POST", route: "/" },
    { method: "POST", route: "/mcp" },
    { method: "POST", route: "/api/microservice/app/set_app_base_url" },
    { method: "OPTIONS", route: "/" },
    { method: "OPTIONS", route: "/mcp" },
    { method: "OPTIONS", route: "/api/microservice/app/set_app_base_url" },
  ])("exempts neither the route nor the method of $method $route", async ({ method, route }) => {
    await expect(
      getThroughMiddleware(requireInstanceToken, route, { method }),
    ).resolves.toStrictEqual(REFUSED);
  });

  test.each(["Bearer wrong", "Bearer ", "Basic env-token", "env-token", "Bearer env-token2"])(
    "refuses the header %j",
    async (authorization) => {
      await expect(answer({ authorization })).resolves.toStrictEqual(REFUSED);
    },
  );

  test.each(["Bearer env-token", "bearer env-token"])(
    "lets the header %j through",
    async (authorization) => {
      await expect(answer({ authorization })).resolves.toStrictEqual(LET_THROUGH);
    },
  );

  test("refuses every token when the environment has none, and logs why once", async () => {
    vi.stubEnv(TOKEN_ENV, "");
    const logError = vi.spyOn(consola, "error").mockReturnValue(undefined);

    await expect(answer({ authorization: `Bearer ${ENV_TOKEN}` })).resolves.toStrictEqual(REFUSED);
    // The token generated for a local server is not one a cloud caller can know
    await expect(
      answer({ authorization: `Bearer ${getMicroservicesToken()}` }),
    ).resolves.toStrictEqual(REFUSED);

    expect(logError).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(TOKEN_ENV));
  });

  test.each([appMode.BROWSER, appMode.DESKTOP, appMode.CLOUD])(
    "checks nothing in %s mode",
    async (mode) => {
      runtimeConfig.public.MODE = mode;

      await expect(answer()).resolves.toStrictEqual(LET_THROUGH);
    },
  );
});

describe("hasMicroservicesToken()", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("is true only for the instance token as a bearer", () => {
    vi.stubEnv(TOKEN_ENV, ENV_TOKEN);

    expect(hasMicroservicesToken(`Bearer ${ENV_TOKEN}`)).toBe(true);
    expect(hasMicroservicesToken("Bearer wrong")).toBe(false);
    expect(hasMicroservicesToken(ENV_TOKEN)).toBe(false);
    expect(hasMicroservicesToken(undefined)).toBe(false);
  });

  test("is false for the generated token when the environment has none", () => {
    vi.stubEnv(TOKEN_ENV, "");

    expect(hasMicroservicesToken(`Bearer ${getMicroservicesToken()}`)).toBe(false);
  });
});
