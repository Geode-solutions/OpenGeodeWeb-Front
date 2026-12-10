// Node imports

// Third party imports
import pTimeout, { TimeoutError } from "p-timeout";
import { consola } from "consola";

// Local imports
import { killMicroservice, projectMicroservices } from "./cleanup.js";

// Longest time an extension may take to start (unzip, back-end and extension server) before it is reported as failed
const EXTENSION_RUN_TIMEOUT_MS = 60_000;
const MILLISECONDS_PER_SECOND = 1000;

interface ExtensionLaunch<Descriptor> {
  descriptor: Descriptor;
  // Kills what the launch started, for an extension that started after its timeout
  stop: () => void | Promise<void>;
}

interface FailedExtension {
  id: string;
  message: string;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

// The launch keeps running after its timeout: when it ends up starting, what it started is killed
async function stopWhenStarted<Descriptor>(
  extensionId: string,
  launch: Promise<ExtensionLaunch<Descriptor>>,
): Promise<void> {
  try {
    const { stop } = await launch;
    consola.warn(`Extension ${extensionId} started after its timeout, stopping it`);
    await stop();
    consola.info(`Extension ${extensionId} stopped`);
  } catch (error) {
    consola.warn(`Extension ${extensionId} failed after its timeout:`, errorMessage(error));
  }
}

async function runWithTimeout<Descriptor>(
  extensionId: string,
  launch: Promise<ExtensionLaunch<Descriptor>>,
  timeoutMs: number,
): Promise<Descriptor> {
  try {
    const { descriptor } = await pTimeout(launch, {
      milliseconds: timeoutMs,
      message: `Extension ${extensionId} did not start within ${timeoutMs / MILLISECONDS_PER_SECOND} s`,
    });
    return descriptor;
  } catch (error) {
    if (error instanceof TimeoutError) {
      // Not awaited: the failure is reported now, the late launch is stopped in the background
      void stopWhenStarted(extensionId, launch);
    }
    throw error;
  }
}

// Runs each extension on its own: one that fails or times out is reported in failedExtensions, the others still run
async function runExtensionsIsolated<Descriptor>(
  extensionsConfig: Readonly<Record<string, { path: string }>>,
  runExtension: (
    extensionId: string,
    extensionPath: string,
  ) => Promise<ExtensionLaunch<Descriptor>>,
  timeoutMs = EXTENSION_RUN_TIMEOUT_MS,
): Promise<{ extensionsArray: Descriptor[]; failedExtensions: FailedExtension[] }> {
  const entries = Object.entries(extensionsConfig);
  const results = await Promise.allSettled(
    entries.map(async ([extensionId, { path: extensionPath }]) => {
      const descriptor = await runWithTimeout(
        extensionId,
        runExtension(extensionId, extensionPath),
        timeoutMs,
      );
      return descriptor;
    }),
  );
  const extensionsArray: Descriptor[] = [];
  const failedExtensions: FailedExtension[] = [];
  for (const [index, result] of results.entries()) {
    const [extensionId] = entries[index] ?? [String(index)];
    if (result.status === "fulfilled") {
      extensionsArray.push(result.value);
    } else {
      const message = errorMessage(result.reason);
      consola.error(`Extension ${extensionId} failed to start:`, message);
      failedExtensions.push({ id: extensionId, message });
    }
  }
  return { extensionsArray, failedExtensions };
}

// Kills the back-end microservice an extension started on this port, if it is registered
async function killExtensionBack(projectFolderPath: string, port: number): Promise<void> {
  const back = projectMicroservices(projectFolderPath).find(
    (microservice) => microservice.type === "back" && microservice.port === port,
  );
  if (back !== undefined) {
    await killMicroservice(back);
  }
}

export { EXTENSION_RUN_TIMEOUT_MS, killExtensionBack, runExtensionsIsolated };
export type { ExtensionLaunch, FailedExtension };
