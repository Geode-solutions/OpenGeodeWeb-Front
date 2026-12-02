// Node imports
import type child_process from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { once } from "node:events";

// Third party imports
import { consola } from "consola";

// Local imports
import { killApp } from "@geode/opengeodeweb-front/shared/scripts.ts";
import { killProcessTree } from "./process_tree.js";

const STOP_TIMEOUT_MS = 10_000;

interface BrowserServer {
  port: number;
  stop: () => Promise<void>;
}

async function waitExit(
  nuxtProcess: child_process.ChildProcessWithoutNullStreams,
  signal: AbortSignal,
): Promise<boolean> {
  try {
    await once(nuxtProcess, "exit", { signal });
    return true;
  } catch {
    return false;
  }
}

async function waitStopTimeout(signal: AbortSignal): Promise<boolean> {
  try {
    await delay(STOP_TIMEOUT_MS, undefined, { signal });
  } catch {
    consola.debug("Nuxt exited before the stop timeout");
  }
  return false;
}

// Asks the server to exit, which stops its microservices, then kills what is left after STOP_TIMEOUT_MS
async function stopServer(
  nuxtProcess: child_process.ChildProcessWithoutNullStreams,
  appBaseUrl: string,
): Promise<void> {
  if (nuxtProcess.exitCode !== null || nuxtProcess.signalCode !== null) {
    return;
  }
  const controller = new AbortController();
  const exited = waitExit(nuxtProcess, controller.signal);
  try {
    await killApp(appBaseUrl);
  } catch (error) {
    consola.debug("killApp request ended with", error);
  }
  const hasExited = await Promise.race([exited, waitStopTimeout(controller.signal)]);
  controller.abort();
  if (!hasExited && nuxtProcess.pid !== undefined) {
    consola.warn("Nuxt did not exit in time, killing its process tree");
    killProcessTree(nuxtProcess.pid);
  }
}

export { stopServer };
export type { BrowserServer };
