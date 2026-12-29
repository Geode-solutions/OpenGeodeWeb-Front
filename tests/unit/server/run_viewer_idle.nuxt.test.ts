// Node imports
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  type FakeServer,
  startFakeHttpServer,
} from "@ogw_tests/unit/helpers/fake_microservice_servers";
import { addBackMetadatas, spawnExitingNode } from "@ogw_tests/unit/helpers/idle_viewer";
import {
  createPath,
  generateProjectFolderPath,
} from "@geode/opengeodeweb-front/server/utils/path.ts";
import { appMode } from "@ogw_shared/app_mode";
import { cleanupBackend } from "@geode/opengeodeweb-front/server/utils/cleanup.ts";
import { post } from "@ogw_tests/unit/helpers/typed_handler";
import { runScript } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";
import runViewerHandler from "@geode/opengeodeweb-front/server/api/local/app/run_viewer.post.ts";

vi.setConfig({ testTimeout: 15_000 });

const { runtimeConfig } = vi.hoisted(() => ({ runtimeConfig: { public: { MODE: "" } } }));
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
// The real cleanup, observed: it starts as soon as the viewer exits, but takes a while to have a visible effect
vi.mock(import("@geode/opengeodeweb-front/server/utils/cleanup.ts"), async (importOriginal) => {
  const cleanup = await importOriginal();
  return { ...cleanup, cleanupBackend: vi.fn<typeof cleanupBackend>(cleanup.cleanupBackend) };
});

const SUCCESS = 200;
const CRASH_CODE = 1;
const CLEANUP_TIMEOUT = { timeout: 10_000 };

function timeoutArgument(): string | undefined {
  const viewerArgs = vi.mocked(runScript).mock.calls[0]?.[2] ?? [];
  return viewerArgs[viewerArgs.indexOf("--timeout") + 1];
}

describe("run_viewer when the page is gone", () => {
  let projectFolderPath = "";
  let back: FakeServer | undefined = undefined;

  beforeEach(async () => {
    vi.clearAllMocks();
    projectFolderPath = createPath(generateProjectFolderPath("ogw-idle"));
    back = await startFakeHttpServer();
    addBackMetadatas(projectFolderPath, back.port);
  });

  afterEach(async () => {
    await back?.close();
    fs.rmSync(projectFolderPath, { recursive: true, force: true });
  });

  async function runViewerExitingWith(
    exitCode: number,
    folderPath = projectFolderPath,
  ): Promise<void> {
    const { child, exit } = await spawnExitingNode(exitCode);
    vi.mocked(runScript).mockResolvedValue(child);
    const response = await post(runViewerHandler, {
      COMMAND_VIEWER: "viewer",
      NUXT_ROOT_PATH: "",
      args: { projectFolderPath: folderPath },
    });

    expect(response.status).toBe(SUCCESS);

    await exit();
  }

  test("stops the back and deletes the project folder in the browser", async () => {
    runtimeConfig.public.MODE = appMode.BROWSER;

    await runViewerExitingWith(0);

    await vi.waitFor(() => {
      expect(fs.existsSync(projectFolderPath)).toBe(false);
    }, CLEANUP_TIMEOUT);

    expect(Number(timeoutArgument())).toBeGreaterThan(0);
    expect(back?.received).toHaveLength(1);
  });

  test("keeps the back when the viewer crashes", async () => {
    runtimeConfig.public.MODE = appMode.BROWSER;

    await runViewerExitingWith(CRASH_CODE);

    expect(cleanupBackend).not.toHaveBeenCalled();
  });

  test("never times out nor deletes a folder the server did not create", async () => {
    runtimeConfig.public.MODE = appMode.BROWSER;
    const userFolderPath = fs.mkdtempSync(path.join(os.tmpdir(), "ogw-user-"));

    await runViewerExitingWith(0, userFolderPath);

    expect(timeoutArgument()).toBe("0");
    expect(cleanupBackend).not.toHaveBeenCalled();

    fs.rmSync(userFolderPath, { recursive: true });
  });

  test("never times out in the desktop app", async () => {
    runtimeConfig.public.MODE = appMode.DESKTOP;

    await runViewerExitingWith(0);

    expect(timeoutArgument()).toBe("0");
    expect(cleanupBackend).not.toHaveBeenCalled();
  });
});
