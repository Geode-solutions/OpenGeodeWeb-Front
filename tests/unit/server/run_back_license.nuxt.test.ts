// Node imports
import { ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  AUTHORIZATION,
  type FakeCloudApi,
  LICENSE,
  LICENSE_SIGNATURE,
  recordLogs,
  startFakeCloudApi,
} from "@ogw_tests/unit/helpers/fake_cloud_api";
import type { NamedChildProcess } from "@geode/opengeodeweb-front/server/utils/scripts.ts";
import { post } from "@ogw_tests/unit/helpers/typed_handler";
import runBackHandler from "@geode/opengeodeweb-front/server/api/local/app/run_back.post.ts";
import { runScript } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";

vi.setConfig({ testTimeout: 10_000 });

const { runtimeConfig } = vi.hoisted(() => ({ runtimeConfig: { public: { CLOUD_API_URL: "" } } }));
vi.mock(import("nitropack/runtime") as Promise<unknown>, () => ({
  useRuntimeConfig: (): typeof runtimeConfig => runtimeConfig,
}));
vi.mock(
  import("@geode/opengeodeweb-front/server/utils/microservices_process.ts"),
  async (importOriginal) => ({
    ...(await importOriginal()),
    runScript: vi.fn<typeof runScript>(),
  }),
);

const SUCCESS = 200;
const SERVER_ERROR = 500;
const BAD_GATEWAY = 502;
// Never started: the route only waits for it to be ready
// oxlint-disable-next-line typescript/no-unsafe-type-assertion
const READY_CHILD = new ChildProcess() as NamedChildProcess;
const LICENSE_ENV = { GEODE_LICENSE_DATA: LICENSE };

// The environment and the arguments of each launch
function launches(): { env: Record<string, string> | undefined; args: readonly string[] }[] {
  return vi.mocked(runScript).mock.calls.map((call) => ({ env: call[5], args: call[2] }));
}

describe("the license of a back started by run_back", () => {
  let projectFolderPath = "";
  let cloudApi: FakeCloudApi | undefined = undefined;

  beforeEach(async () => {
    vi.stubEnv("GEODE_LICENSE_DATA", undefined);
    vi.mocked(runScript).mockReset().mockResolvedValue(READY_CHILD);
    projectFolderPath = fs.mkdtempSync(path.join(os.tmpdir(), "ogw-license-"));
    cloudApi = await startFakeCloudApi();
    runtimeConfig.public.CLOUD_API_URL = cloudApi.url;
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await cloudApi?.close();
    fs.rmSync(projectFolderPath, { recursive: true, force: true });
  });

  async function postRunBack(headers?: Record<string, string>, args = {}): Promise<Response> {
    const response = await post(
      runBackHandler,
      { COMMAND_BACK: "back", NUXT_ROOT_PATH: "", args: { projectFolderPath, ...args } },
      headers,
    );
    return response;
  }

  test("is only in its environment", async () => {
    const logs = recordLogs();

    const response = await postRunBack({ authorization: AUTHORIZATION });

    expect(response.status).toBe(SUCCESS);
    expect(launches().map(({ env }) => env)).toStrictEqual([LICENSE_ENV]);
    expect(launches()[0]?.args.join(" ")).not.toContain(LICENSE_SIGNATURE);
    await expect(response.text()).resolves.not.toContain(LICENSE_SIGNATURE);
    expect(logs()).not.toContain(LICENSE_SIGNATURE);
  });

  test("is not written to the disk", async () => {
    await postRunBack({ authorization: AUTHORIZATION });
    const metadatas = fs.readFileSync(path.join(projectFolderPath, "microservices.json"), "utf8");

    expect(fs.readdirSync(projectFolderPath)).toStrictEqual(["microservices.json"]);
    expect(metadatas).not.toContain(LICENSE_SIGNATURE);
  });

  test("is kept when the port is taken", async () => {
    vi.mocked(runScript).mockRejectedValueOnce(new Error("Address already in use"));

    const response = await postRunBack({ authorization: AUTHORIZATION });

    expect(response.status).toBe(SUCCESS);
    expect(launches().map(({ env }) => env)).toStrictEqual([LICENSE_ENV, LICENSE_ENV]);
    expect(cloudApi?.received).toHaveLength(1);
  });

  test("never comes from the request", async () => {
    await postRunBack(undefined, { env: { PATH: "/elsewhere" } });

    expect(launches().map(({ env }) => env)).toStrictEqual([{}]);
  });

  test("is required to start the back of a logged in user", async () => {
    const logs = recordLogs();
    await cloudApi?.close();
    cloudApi = await startFakeCloudApi({ status: SERVER_ERROR, body: { description: "down" } });
    runtimeConfig.public.CLOUD_API_URL = cloudApi.url;

    const response = await postRunBack({ authorization: AUTHORIZATION });

    expect(response.status).toBe(BAD_GATEWAY);
    await expect(response.json()).resolves.toMatchObject({
      code: BAD_GATEWAY,
      description: "Unable to get the Vease license: down",
    });
    expect(launches()).toStrictEqual([]);
    expect(logs()).not.toContain(AUTHORIZATION);
  });
});
