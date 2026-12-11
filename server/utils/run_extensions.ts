// Node imports

// Third party imports
import { consola } from "consola";

// Local imports
import { killMicroservice, projectMicroservices } from "./cleanup.js";
import type { LocalExtensionsRunResponseFailedExtension } from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import { errorMessage } from "@geode/opengeodeweb-front/shared/utils/error_message.ts";
import { withLateTimeout } from "@geode/opengeodeweb-front/shared/utils/late_timeout.ts";

// Longest time an extension may take to start (unzip, back-end and extension server) before it is reported as failed
const EXTENSION_RUN_TIMEOUT_MS = 60_000;

type FailedExtension = LocalExtensionsRunResponseFailedExtension;

interface ExtensionLaunch<Descriptor> {
  descriptor: Descriptor;
  // Kills what the launch started, for an extension that started after its timeout
  stop: () => void | Promise<void>;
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
  // The failure is reported now, the late launch is stopped in the background
  const { descriptor } = await withLateTimeout(launch, {
    milliseconds: timeoutMs,
    description: `Extension ${extensionId} did not start`,
    onLate: async (lateLaunch) => {
      await stopWhenStarted(extensionId, lateLaunch);
    },
  });
  return descriptor;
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
export type { ExtensionLaunch };
