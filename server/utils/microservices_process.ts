// Node imports
import child_process from "node:child_process";
import path from "node:path";

// Third party imports
import { consola } from "consola";

// Local imports
import { type NamedChildProcess, waitForReady } from "./scripts.js";
import { executablePath } from "./path.js";
import { microservicesTokenEnv } from "./microservices_token.js";
import { registerChild } from "./child_registry.js";

interface ViewerIdleExit {
  // How long the viewer waits without any connected page before it exits
  timeoutSeconds: number;
  onExit: () => Promise<void>;
}

interface RunArgs {
  projectFolderPath: string;
  uploadFolderPath?: string;
  // Viewer only: without it, the viewer never exits by itself
  idleExit?: ViewerIdleExit;
  // Back only: variables added to its environment. They may be secret: never log them
  env?: Record<string, string>;
  [key: string]: unknown;
}

const MILLISECONDS_PER_SECOND = 1000;
const DEFAULT_TIMEOUT_SECONDS = 120;
const MAX_PORT_RETRIES = 1;
const DEFAULT_RUN_ARGS: RunArgs = { projectFolderPath: "" };
// The page opened by address instead of localhost. Flask-CORS reads it as a regular expression that only has to match
// The start of an origin: without the "$", http://127.0.0.1.example.com would be allowed too.
const IPV4_LOOPBACK_ORIGIN = String.raw`http://127\.0\.0\.1(:\d+)?$`;
const LISTENING_LOG_PATTERN = /^Listening on https?:\/\/.+:\d+\/?\s*$/mu;

async function runScript(
  execPath: string,
  execName: string,
  args: readonly string[],
  expectedResponse: string,
  timeoutSeconds = DEFAULT_TIMEOUT_SECONDS,
  env: Record<string, string> = {},
): Promise<NamedChildProcess> {
  const command = executablePath(execPath, execName);
  consola.debug("runScript", command, args);
  const child = child_process.spawn(command, args, {
    env: { ...process.env, ...env, ...microservicesTokenEnv() },
    stdio: ["ignore", "pipe", "pipe"],
  }) as NamedChildProcess;
  registerChild(child);
  child.name = command.replace(/^.*[\\/]/u, "");
  child.on("spawn", () => {
    consola.info(`[${child.name}] spawned, pid=${child.pid}`);
  });
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutSeconds * MILLISECONDS_PER_SECOND);
  if (typeof timer.unref === "function") {
    timer.unref();
  }
  try {
    const result = await waitForReady(child, expectedResponse, controller.signal);
    clearTimeout(timer);
    return result;
  } catch (error) {
    clearTimeout(timer);
    child.kill();
    throw error;
  }
}

// Windows reports a taken port as WinError 10048 ("only one usage of each socket address")
function isPortInUseError(error: unknown): boolean {
  return /EADDRINUSE|address already in use|port already in use|only one usage of each socket address/iu.test(
    String(error),
  );
}

function resolveUploadFolderPath(
  projectFolderPath: string,
  uploadFolderPath: string | undefined,
): string {
  if (uploadFolderPath !== undefined && uploadFolderPath !== "") {
    return uploadFolderPath;
  }
  return path.join(projectFolderPath, "uploads");
}

function backArgs(args: RunArgs, port: number): string[] {
  const { projectFolderPath } = args;
  if (!projectFolderPath) {
    throw new Error("projectFolderPath is required");
  }
  const uploadFolderPath = resolveUploadFolderPath(projectFolderPath, args.uploadFolderPath);
  const executableArgs = [
    "--port",
    String(port),
    "--project_folder_path",
    projectFolderPath,
    "--upload_folder_path",
    uploadFolderPath,
    "--allowed_origins",
    "http://localhost:*",
    IPV4_LOOPBACK_ORIGIN,
    "--timeout",
    "0",
  ];
  if (process.env.NODE_ENV === undefined || process.env.NODE_ENV === "development") {
    executableArgs.push("--debug");
  }
  return executableArgs;
}

async function waitUntilListening(
  child: child_process.ChildProcessWithoutNullStreams,
): Promise<void> {
  child.stderr.on("data", (data: Buffer) => {
    consola.info(`[${child.spawnfile}] STDERR:`, data.toString().trim());
  });
  child.on("close", (code) => {
    consola.info(`[${child.spawnfile}] exited with code ${code}`);
  });
  // oxlint-disable-next-line typescript/no-unnecessary-condition
  for await (const chunk of child.stdout) {
    const output = String(chunk);
    consola.info(`[${child.spawnfile}] STDOUT:`, output.trim());
    if (LISTENING_LOG_PATTERN.test(output)) {
      child.stdout.on("data", (data: Buffer) => {
        consola.info(`[${child.spawnfile}] STDOUT:`, data.toString().trim());
      });
      return;
    }
  }
  throw new Error(`${child.spawnfile} exited before becoming ready`);
}

export {
  DEFAULT_RUN_ARGS,
  MAX_PORT_RETRIES,
  backArgs,
  isPortInUseError,
  runScript,
  waitUntilListening,
};
export type { RunArgs, ViewerIdleExit };
