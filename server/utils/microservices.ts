// Node imports
import child_process, { type ChildProcess } from "node:child_process";
import fs from "node:fs";

// Third party imports
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_schemas.json" with { type: "json" };
import { consola } from "consola";

// Local imports
import {
  DEFAULT_RUN_ARGS,
  MAX_PORT_RETRIES,
  type RunArgs,
  type ViewerIdleExit,
  backArgs,
  isPortInUseError,
  runScript,
  waitUntilListening,
} from "./microservices_process.js";
import { type Microservice, microservicesMetadatasPath, projectMicroservices } from "./cleanup.js";
import { addNginxLocation, addSupervisorProgram } from "./cloud.js";
import { executablePath } from "./path.js";
import { getAvailablePort } from "./scripts.js";
import { microservicesTokenEnv } from "./microservices_token.js";
import { registerChild } from "./child_registry.js";

async function runBack(
  execName: string,
  execPath: string,
  args: RunArgs = DEFAULT_RUN_ARGS,
  attempts = 0,
): Promise<number> {
  let port: number | undefined = undefined;
  try {
    port = await getAvailablePort();
    const executableArgs = backArgs(args, port);
    consola.debug("runBack", execPath, execName, executableArgs);
    await runScript(execPath, execName, executableArgs, "Serving", undefined, args.env);
    return port;
  } catch (error) {
    if (!isPortInUseError(error)) {
      consola.error("runBack error", error);
      throw error;
    }
    if (attempts <= MAX_PORT_RETRIES) {
      consola.info("Retrying runBack on conflicting port", port);
      const newPort = await runBack(execName, execPath, args, attempts + 1);
      return newPort;
    }
  }
  throw new Error(`runBack failed to run ${execName}`);
}

// A timed out viewer exits with code 0. After a crash, the back is kept: the page may still use it.
async function cleanupAfterIdleExit(code: number | null, idleExit: ViewerIdleExit): Promise<void> {
  if (code !== 0) {
    return;
  }
  try {
    await idleExit.onExit();
  } catch (error) {
    consola.error("Cleanup after the viewer exit failed", error);
  }
}

async function runViewer(
  execName: string,
  execPath: string,
  args: RunArgs = DEFAULT_RUN_ARGS,
  attempts = 0,
): Promise<number> {
  const { projectFolderPath, idleExit } = args;
  if (!projectFolderPath) {
    throw new Error("projectFolderPath is required");
  }
  let port: number | undefined = undefined;
  try {
    port = await getAvailablePort();
    const viewerArgs = [
      "--port",
      String(port),
      "--project_folder_path",
      projectFolderPath,
      "--timeout",
      String(idleExit?.timeoutSeconds ?? 0),
    ];
    consola.debug("runViewer", execPath, execName, viewerArgs);
    const viewer = await runScript(execPath, execName, viewerArgs, "Starting factory");
    if (idleExit !== undefined) {
      viewer.once("exit", (code) => {
        void cleanupAfterIdleExit(code, idleExit);
      });
    }
    return port;
  } catch (error) {
    if (!isPortInUseError(error)) {
      consola.error("runViewer error", error);
      throw error;
    }
    if (attempts <= MAX_PORT_RETRIES) {
      consola.info("Retrying runViewer on conflicting port", port);
      const newPort = await runViewer(execName, execPath, args, attempts + 1);
      return newPort;
    }
  }
  throw new Error(`runViewer failed to run ${execName}`);
}

async function runExtension(
  extensionId: string,
  execName: string,
  execPath: string,
  args: RunArgs = DEFAULT_RUN_ARGS,
  attempts = 0,
): Promise<number> {
  let port: number | undefined = undefined;
  try {
    port = await getAvailablePort();
    const executableArgs = backArgs(args, port);
    const command = executablePath(execPath, execName);
    consola.debug("runExtension", execPath, execName, executableArgs);
    addSupervisorProgram(extensionId, command, executableArgs, microservicesTokenEnv());
    addNginxLocation(extensionId, port);
    return port;
  } catch (error) {
    if (!isPortInUseError(error)) {
      consola.error("runExtension error", error);
      throw error;
    }
    if (attempts <= MAX_PORT_RETRIES) {
      consola.info("Retrying runExtension on conflicting port", port);
      const newPort = await runExtension(extensionId, execName, execPath, args, attempts + 1);
      return newPort;
    }
  }
  throw new Error(`runExtension failed to run ${extensionId}`);
}
// Returns the child process with the port, so that a server started too late can be killed
async function runExtensionServer(
  entryPath: string,
  attempts = 0,
): Promise<{ port: number; child: ChildProcess }> {
  let port: number | undefined = undefined;
  try {
    port = await getAvailablePort();
    consola.info("runExtensionServer", entryPath, port);
    const child = child_process.spawn("node", [entryPath], {
      env: {
        ...process.env,
        ...microservicesTokenEnv(),
        PORT: String(port),
      },
    });
    registerChild(child);
    await waitUntilListening(child);
    return { port, child };
  } catch (error) {
    if (!isPortInUseError(error)) {
      consola.error("runExtensionServer error", error);
      throw error;
    }
    if (attempts <= MAX_PORT_RETRIES) {
      consola.warn("Retrying runExtensionServer on conflicting port", port);
      const server = await runExtensionServer(entryPath, attempts + 1);
      return server;
    }
  }
  throw new Error(`runExtensionServer failed to run ${entryPath}`);
}

function addMicroserviceMetadatas(projectFolderPath: string, serviceObj: Microservice): void {
  const microservices = projectMicroservices(projectFolderPath);
  let enriched: Microservice = { ...serviceObj };
  if (serviceObj.type === "back") {
    const schema = back_schemas.opengeodeweb_back.kill;
    const [method] = schema.methods;
    enriched = {
      ...enriched,
      url: `http://localhost:${serviceObj.port}/${schema.$id}`,
      method,
    };
  } else if (serviceObj.type === "viewer") {
    enriched = {
      ...enriched,
      url: `ws://localhost:${serviceObj.port}/ws`,
    };
  }
  microservices.push(enriched);
  fs.writeFileSync(
    microservicesMetadatasPath(projectFolderPath),
    JSON.stringify(
      {
        microservices,
      },
      undefined,
      2,
    ),
  );
}

export { addMicroserviceMetadatas, runBack, runExtension, runExtensionServer, runViewer };
