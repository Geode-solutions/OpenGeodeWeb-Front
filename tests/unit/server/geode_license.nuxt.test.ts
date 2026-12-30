// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  AUTHORIZATION,
  type FakeCloudApi,
  LICENSE,
  LICENSE_SIGNATURE,
  eventWith,
  recordLogs,
  startFakeCloudApi,
} from "@ogw_tests/unit/helpers/fake_cloud_api";
import {
  GEODE_LICENSE_TIMEOUT_MS,
  geodeLicenseEnv,
} from "@geode/opengeodeweb-front/server/utils/geode_license.ts";

vi.setConfig({ testTimeout: 10_000 });

const { runtimeConfig } = vi.hoisted(() => ({ runtimeConfig: { public: { CLOUD_API_URL: "" } } }));
vi.mock(import("nitropack/runtime") as Promise<unknown>, () => ({
  useRuntimeConfig: (): typeof runtimeConfig => runtimeConfig,
}));

const LICENSE_ENV = "GEODE_LICENSE_DATA";
const OTHER_LICENSE = "[OTHER_PRODUCT]\nlic_ver = 200\nsig = other-signature";
const LICENSE_REQUEST = { route: "/api/cloud_api/license/vease", authorization: AUTHORIZATION };
const SERVER_ERROR = 500;
const FORBIDDEN = 403;
const BAD_GATEWAY = 502;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("The license was expected to be unavailable");
}

describe("geodeLicenseEnv()", () => {
  let cloudApi: FakeCloudApi | undefined = undefined;

  async function answerWith(answer?: Parameters<typeof startFakeCloudApi>[0]): Promise<void> {
    await cloudApi?.close();
    cloudApi = await startFakeCloudApi(answer);
    runtimeConfig.public.CLOUD_API_URL = cloudApi.url;
  }

  beforeEach(async () => {
    vi.stubEnv(LICENSE_ENV, undefined);
    await answerWith();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await cloudApi?.close();
    cloudApi = undefined;
  });

  test("requests nothing without a logged in user", async () => {
    await expect(geodeLicenseEnv(eventWith())).resolves.toStrictEqual({});
    expect(cloudApi?.received).toStrictEqual([]);
  });

  test("gets the license with the token of the user", async () => {
    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).resolves.toStrictEqual({
      [LICENSE_ENV]: LICENSE,
    });
    expect(cloudApi?.received).toStrictEqual([LICENSE_REQUEST]);
    expect(process.env[LICENSE_ENV]).toBeUndefined();
  });

  test("gets the license when the variable is empty", async () => {
    vi.stubEnv(LICENSE_ENV, "");

    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).resolves.toStrictEqual({
      [LICENSE_ENV]: LICENSE,
    });
  });

  test.each([
    { content: "a license of the product", value: `${OTHER_LICENSE}\n\n[VIEWABLES]\nsig = mine` },
    { content: "a license with Windows line ends", value: "[VIEWABLES]\r\nsig = mine\r\n" },
    { content: "base64 text", value: Buffer.from(OTHER_LICENSE).toString("base64") },
    { content: "a section name inside a line", value: "path/[OTHER_PRODUCT]/license" },
  ])("keeps $content", async ({ value }) => {
    vi.stubEnv(LICENSE_ENV, value);

    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).resolves.toStrictEqual({});
    expect(cloudApi?.received).toStrictEqual([]);
  });

  test.each([
    { content: "other products", value: OTHER_LICENSE },
    { content: "products with a similar name", value: "[VIEWABLES_PRO]\nsig = [VIEWABLES] no" },
  ])("adds the license to the one of $content", async ({ value }) => {
    vi.stubEnv(LICENSE_ENV, value);

    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).resolves.toStrictEqual({
      [LICENSE_ENV]: `${value}\n\n${LICENSE}`,
    });
    expect(process.env[LICENSE_ENV]).toBe(value);
  });

  test("tries twice, then gives the reason of the failure", async () => {
    await answerWith({
      status: SERVER_ERROR,
      body: { code: SERVER_ERROR, name: "Error", description: "Failed to get the license" },
    });

    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).rejects.toMatchObject({
      statusCode: BAD_GATEWAY,
      message: "Unable to get the Vease license: Failed to get the license",
    });
    expect(cloudApi?.received).toStrictEqual([LICENSE_REQUEST, LICENSE_REQUEST]);
  });

  test("gives the reason of a refusal", async () => {
    await answerWith({ status: FORBIDDEN, body: { description: "Terms not accepted" } });

    await expect(geodeLicenseEnv(eventWith(AUTHORIZATION))).rejects.toMatchObject({
      statusCode: BAD_GATEWAY,
      message: "Unable to get the Vease license: Terms not accepted",
    });
  });

  test("fails on an answer without a license, and does not show it", async () => {
    const logs = recordLogs();
    await answerWith({ body: { unexpected: LICENSE } });

    const error = await failureOf(geodeLicenseEnv(eventWith(AUTHORIZATION)));

    expect(error).toMatchObject({
      statusCode: BAD_GATEWAY,
      message: "Unable to get the Vease license: the answer holds no license",
    });
    expect(JSON.stringify(error)).not.toContain(LICENSE_SIGNATURE);
    expect(logs()).not.toContain(LICENSE_SIGNATURE);
  });

  test("fails when the network is dead", async () => {
    await answerWith({ hangs: true });
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const failure = failureOf(geodeLicenseEnv(eventWith(AUTHORIZATION)));
    await vi.advanceTimersByTimeAsync(GEODE_LICENSE_TIMEOUT_MS);

    await expect(failure).resolves.toMatchObject({
      statusCode: BAD_GATEWAY,
      message: `Unable to get the Vease license: cloud_api/license/vease: Timed out after ${GEODE_LICENSE_TIMEOUT_MS}ms`,
    });
  });
});
