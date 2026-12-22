// Node.js imports
import path from "node:path";

// Third party imports
import type { TestProject } from "vitest/node";

// Local imports
import { addMicroserviceMetadatas, runBack, runViewer } from "@ogw_server/utils/microservices";
import { createPath, generateProjectFolderPath } from "@ogw_server/utils/path";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { getMicroservicesToken } from "@ogw_server/utils/microservices_token";

// Local constants
const COMMAND_BACK = "opengeodeweb-back";
const COMMAND_VIEWER = "opengeodeweb-viewer";
const PROJECT = "ogw-vitest-integration";
const rootPath = path.resolve(import.meta.dirname, "..", "..");
const uploadFolderPath = path.join("tests", "integration", "data", "uploads");

interface IntegrationMicroservices {
  backPort: number;
  viewerPort: number;
  projectFolderPath: string;
  // The instance token the microservices were started with: the tests send it like the app does
  token: string;
}

declare module "vitest" {
  interface ProvidedContext {
    // One back and viewer per worker, the worker of pool id N takes the N-th
    integrationMicroservices: IntegrationMicroservices[];
  }
}

// Each microservice is registered as soon as it runs, so that the teardown kills it even if the other fails
async function startMicroservices(projectFolderPath: string): Promise<IntegrationMicroservices> {
  createPath(projectFolderPath);
  async function startBack(): Promise<number> {
    const port = await runBack(COMMAND_BACK, rootPath, { projectFolderPath, uploadFolderPath });
    addMicroserviceMetadatas(projectFolderPath, { type: "back", name: COMMAND_BACK, port });
    return port;
  }
  async function startViewer(): Promise<number> {
    const port = await runViewer(COMMAND_VIEWER, rootPath, { projectFolderPath });
    addMicroserviceMetadatas(projectFolderPath, { type: "viewer", name: COMMAND_VIEWER, port });
    return port;
  }
  const [backPort, viewerPort] = await Promise.all([startBack(), startViewer()]);
  return { backPort, viewerPort, projectFolderPath, token: getMicroservicesToken() };
}

// The microservices are started once for the run instead of once per test file; each file imports its own data
// And the viewer resets its scene on every connection, so the files stay independent
async function setup(project: TestProject): Promise<() => Promise<void>> {
  const projectFolderPaths = Array.from({ length: project.config.maxWorkers }, () =>
    generateProjectFolderPath(PROJECT),
  );
  async function teardown(): Promise<void> {
    await Promise.all(
      projectFolderPaths.map(async (folderPath) => {
        await cleanupBackend(folderPath, getMicroservicesToken());
      }),
    );
  }
  const started = await Promise.allSettled(
    projectFolderPaths.map(async (folderPath) => {
      const microservices = await startMicroservices(folderPath);
      return microservices;
    }),
  );
  const failure = started.find((result) => result.status === "rejected");
  if (failure) {
    await teardown();
    throw failure.reason;
  }
  project.provide(
    "integrationMicroservices",
    started
      .filter(
        (result): result is PromiseFulfilledResult<IntegrationMicroservices> =>
          result.status === "fulfilled",
      )
      .map((result) => result.value),
  );
  return teardown;
}

// Vitest calls the setup export of a global setup file, and the function it returns as teardown
export { setup };
