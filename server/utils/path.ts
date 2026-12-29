// Node imports
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout } from "node:timers/promises";

// Third party imports
import { consola } from "consola";
import { v4 as uuidv4 } from "uuid";

// Local imports
import { appMode } from "@geode/opengeodeweb-front/shared/app_mode.ts";
import { commandExistsSync } from "./scripts.ts";

function executableName(execName: string): string {
  if (process.platform === "win32") {
    return `${execName}.exe`;
  }
  return execName;
}

function findExecutableInDir(
  baseDir: string,
  execName: string,
  osExecutableName: string,
): string | undefined {
  const oneFilePath = path.join(baseDir, osExecutableName);
  if (fs.existsSync(oneFilePath) && fs.statSync(oneFilePath).isFile()) {
    consola.info(`[executablePath] Found OneFile executable: ${oneFilePath}`);
    return oneFilePath;
  }
  const oneDirPath = path.join(baseDir, execName, osExecutableName);
  if (fs.existsSync(oneDirPath) && fs.statSync(oneDirPath).isFile()) {
    consola.info(`[executablePath] Found OneDir executable: ${oneDirPath}`);
    return oneDirPath;
  }
  consola.info(
    `[executablePath] Executable not found in ${baseDir} (tried OneFile and OneDir): ${execName}`,
  );
  return undefined;
}

function executablePath(execPath: string, execName: string): string {
  const osExecutableName = executableName(execName);
  const resourcesPath = process.env.RESOURCES_PATH;
  const mode = process.env.MODE;
  const nodeEnv = process.env.NODE_ENV;

  consola.debug("[executablePath]", { execPath, execName, mode, nodeEnv, resourcesPath });

  if (commandExistsSync(osExecutableName)) {
    consola.info(`[executablePath] Found executable in PATH: ${osExecutableName}`);
    return osExecutableName;
  }

  const foundAtExecPath = findExecutableInDir(execPath, execName, osExecutableName);
  if (foundAtExecPath !== undefined && foundAtExecPath !== "") {
    return foundAtExecPath;
  }
  if (mode === appMode.DESKTOP && nodeEnv === "production") {
    if (resourcesPath !== undefined && resourcesPath !== "") {
      const foundInResources = findExecutableInDir(resourcesPath, execName, osExecutableName);
      if (foundInResources !== undefined && foundInResources !== "") {
        return foundInResources;
      }
    }
    throw new Error(
      `Executable not found in execPath (${execPath}) or resourcesPath (${resourcesPath}): ${osExecutableName}`,
    );
  }

  throw new Error(`Executable not found: ${osExecutableName}`);
}

function createPath(dirPath: string): string {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, {
      recursive: true,
    });
    consola.info(`${dirPath} directory created successfully!`);
  }
  return dirPath;
}

const generatedProjectFolderPaths = new Set<string>();

function generateProjectFolderPath(projectName: string): string {
  const projectFolderPath = path.join(os.tmpdir(), projectName.replaceAll("/", "_"), uuidv4());
  generatedProjectFolderPaths.add(projectFolderPath);
  return projectFolderPath;
}

// Only these folders may be deleted: any other path given by a request can be a folder of the user
function isGeneratedProjectFolderPath(projectFolderPath: string): boolean {
  return generatedProjectFolderPaths.has(projectFolderPath);
}

function extensionFolderPath(projectFolderPath: string, extensionId: string): string {
  return path.join(projectFolderPath, "extensions", extensionId);
}
async function lookForLocalExtensionDistPath(
  rootPath: string,
  extentionRepoName: string,
  frontendFile: string,
): Promise<string | undefined> {
  const localExtensionPath = path.join(rootPath, "..", extentionRepoName);
  const localExtensionDistPath = path.join(localExtensionPath, "dist");
  if (!fs.existsSync(localExtensionDistPath)) {
    return undefined;
  }
  consola.info(
    `[extensionFrontendPath] Found existing folder: ${localExtensionDistPath}, deleting it...`,
  );
  fs.rmSync(localExtensionDistPath, {
    recursive: true,
    force: true,
  });
  const now = new Date();
  fs.utimesSync(path.join(localExtensionPath, "package.json"), now, now);
  const rebuiltFilePath = path.join(localExtensionDistPath, frontendFile);
  const MAX_DELETE_FOLDER_RETRIES = 10;
  const MILLISECONDS_PER_RETRY = 1000;
  for (let i = 0; i <= MAX_DELETE_FOLDER_RETRIES; i += 1) {
    if (fs.existsSync(rebuiltFilePath)) {
      consola.info(`Found rebuilt file: ${rebuiltFilePath}`);
      return rebuiltFilePath;
    }
    consola.info(`Waiting for rebuild... attempt ${i}/${MAX_DELETE_FOLDER_RETRIES}`);
    // oxlint-disable-next-line no-await-in-loop
    await setTimeout(MILLISECONDS_PER_RETRY);
  }
  return undefined;
}
async function extensionFrontendPath(
  unzippedExtensionPath: string,
  frontendFile: string,
  rootPath: string,
  extensionId: string,
): Promise<string> {
  consola.debug("[extensionFrontendPath]", {
    unzippedExtensionPath,
    frontendFile,
    rootPath,
    extensionId,
  });
  const extentionRepoName = extensionId
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("-");
  const localFilePath = await lookForLocalExtensionDistPath(
    rootPath,
    extentionRepoName,
    frontendFile,
  );
  if (localFilePath !== undefined && localFilePath !== "") {
    return localFilePath;
  }
  const unzippedfrontendFilePath = path.join(unzippedExtensionPath, frontendFile);
  if (fs.existsSync(unzippedfrontendFilePath)) {
    return unzippedfrontendFilePath;
  }
  throw new Error(`Failed to find ${unzippedfrontendFilePath}`);
}
function extensionBackendPath(
  unzippedExtensionPath: string,
  backendExecutableName: string,
): string {
  const backendExecutablePath = path.join(
    unzippedExtensionPath,
    executableName(backendExecutableName),
  );
  consola.debug("runExtensions", {
    backendExecutablePath,
  });
  return backendExecutablePath;
}
function extensionServerEntryPath(unzippedExtensionPath: string, entry: string): string {
  return path.join(unzippedExtensionPath, entry);
}
export {
  createPath,
  extensionBackendPath,
  extensionFrontendPath,
  extensionFolderPath,
  extensionServerEntryPath,
  executablePath,
  executableName,
  generateProjectFolderPath,
  isGeneratedProjectFolderPath,
};
