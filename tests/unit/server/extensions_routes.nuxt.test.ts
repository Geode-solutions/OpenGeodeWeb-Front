// Node imports
import fs from "node:fs";

// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  AUTHORIZATION,
  type FakeCloudApi,
  LICENSE,
  startFakeCloudApi,
} from "@ogw_tests/unit/helpers/fake_cloud_api";
import { EXTENSIONS, GOOD_METADATA } from "@ogw_tests/unit/helpers/extensions";
import {
  deleteFolderRecursive,
  getMicroserviceByName,
  killMicroservice,
} from "@geode/opengeodeweb-front/server/utils/cleanup.ts";
import {
  extensionsConf,
  removeExtensionFromConf,
} from "@geode/opengeodeweb-front/server/utils/app_config.ts";
import killHandler from "@geode/opengeodeweb-front/server/api/local/extensions/kill.post.ts";
import { post } from "@ogw_tests/unit/helpers/typed_handler";
import { readExtensionMetadata } from "@geode/opengeodeweb-front/server/utils/extension.ts";
import { runBack } from "@geode/opengeodeweb-front/server/utils/microservices.ts";
import runHandler from "@geode/opengeodeweb-front/server/api/local/extensions/run.post.ts";

const SUCCESS = 200;
const SERVICE_UNAVAILABLE = 503;
// Hoisted with the vi.mock factories that use them
const { BACK_PORT, FRONTEND_CONTENT, runtimeConfig } = vi.hoisted(() => ({
  BACK_PORT: 5001,
  FRONTEND_CONTENT: "export default {}",
  runtimeConfig: { public: { CLOUD_API_URL: "" } },
}));
const PROJECT = { projectFolderPath: "/project", projectName: "project" };

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("nitropack/runtime") as Promise<unknown>, () => ({
  useRuntimeConfig: (): typeof runtimeConfig => runtimeConfig,
}));
vi.mock(import("@geode/opengeodeweb-front/server/utils/cleanup.ts") as Promise<unknown>, () => ({
  deleteFolderRecursive: vi.fn<() => Promise<void>>(),
  getMicroserviceByName: vi.fn<() => undefined>(),
  killMicroservice: vi.fn<() => Promise<void>>(),
  projectMicroservices: vi.fn<() => never[]>(() => []),
}));
vi.mock(import("@geode/opengeodeweb-front/server/utils/app_config.ts") as Promise<unknown>, () => ({
  extensionsConf: vi.fn<() => typeof EXTENSIONS>(),
  removeExtensionFromConf: vi.fn<() => Promise<void>>(),
}));
vi.mock(import("@geode/opengeodeweb-front/server/utils/extension.ts") as Promise<unknown>, () => ({
  readExtensionFrontend: vi.fn<() => Promise<string>>().mockResolvedValue(FRONTEND_CONTENT),
  readExtensionMetadata: vi.fn<() => Promise<typeof GOOD_METADATA>>(),
}));
vi.mock(
  import("@geode/opengeodeweb-front/server/utils/microservices.ts") as Promise<unknown>,
  () => ({
    addMicroserviceMetadatas: vi.fn<() => void>(),
    runBack: vi.fn<() => Promise<number>>().mockResolvedValue(BACK_PORT),
    runExtensionServer: vi.fn<() => Promise<never>>(),
  }),
);
vi.mock(import("@geode/opengeodeweb-front/server/utils/server.ts") as Promise<unknown>, () => ({
  unzipFile: vi.fn<() => Promise<string>>().mockResolvedValue("/project/extensions/unzipped"),
}));

describe("local extensions run", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(fs, "chmodSync").mockReturnValue();
  });

  test("runs the other extensions when one fails to load", async () => {
    vi.mocked(extensionsConf).mockReturnValue(EXTENSIONS);
    vi.mocked(readExtensionMetadata)
      .mockResolvedValueOnce(GOOD_METADATA)
      .mockRejectedValueOnce(new Error("metadata.json is missing"));

    const response = await post(runHandler, PROJECT);

    expect(response.status).toBe(SUCCESS);
    await expect(response.json()).resolves.toStrictEqual({
      statusCode: SUCCESS,
      extensionsArray: [
        {
          id: "good",
          name: "good",
          version: "1.0.0",
          frontendContent: FRONTEND_CONTENT,
          port: BACK_PORT,
        },
      ],
      failedExtensions: [{ id: "bad", message: "metadata.json is missing" }],
    });
  });
});

describe("the license of the extension backs", () => {
  let cloudApi: FakeCloudApi | undefined = undefined;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.stubEnv("GEODE_LICENSE_DATA", undefined);
    vi.spyOn(fs, "chmodSync").mockReturnValue();
    vi.mocked(extensionsConf).mockReturnValue(EXTENSIONS);
    vi.mocked(readExtensionMetadata).mockResolvedValue(GOOD_METADATA);
    cloudApi = await startFakeCloudApi();
    runtimeConfig.public.CLOUD_API_URL = cloudApi.url;
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await cloudApi?.close();
  });

  test("is requested once for all the extensions", async () => {
    const response = await post(runHandler, PROJECT, { authorization: AUTHORIZATION });

    expect(response.status).toBe(SUCCESS);
    expect(cloudApi?.received).toHaveLength(1);
    expect(vi.mocked(runBack).mock.calls.map((call) => call[2]?.env)).toStrictEqual([
      { GEODE_LICENSE_DATA: LICENSE },
      { GEODE_LICENSE_DATA: LICENSE },
    ]);
  });

  test("is not requested without extensions, even when the Cloud API is unavailable", async () => {
    await cloudApi?.close();
    cloudApi = await startFakeCloudApi({ status: SERVICE_UNAVAILABLE });
    runtimeConfig.public.CLOUD_API_URL = cloudApi.url;
    vi.mocked(extensionsConf).mockReturnValue({});

    const response = await post(runHandler, PROJECT, { authorization: AUTHORIZATION });

    expect(response.status).toBe(SUCCESS);
    await expect(response.json()).resolves.toStrictEqual({
      statusCode: SUCCESS,
      extensionsArray: [],
      failedExtensions: [],
    });
    expect(cloudApi.received).toStrictEqual([]);
  });
});

describe("local extensions kill", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("removes an extension that is not running", async () => {
    vi.mocked(getMicroserviceByName).mockReturnValue(undefined);

    const response = await post(killHandler, { ...PROJECT, extensionId: "broken" });

    expect(response.status).toBe(SUCCESS);
    expect(removeExtensionFromConf).toHaveBeenCalledWith("project", "broken");
    expect(deleteFolderRecursive).toHaveBeenCalledWith(expect.stringContaining("broken"));
    expect(killMicroservice).not.toHaveBeenCalled();
  });
});
