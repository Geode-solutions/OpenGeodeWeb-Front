// Node.js imports
import { readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";

// Third party imports
import Conf from "conf";
import StreamZip from "node-stream-zip";
import { consola } from "consola";
import sanitize from "sanitize-filename";

// Local imports

interface ExtensionsConfigSchema {
  extensions: Record<string, { path: string }>;
}

function projectConf(projectName: string): Conf<ExtensionsConfigSchema> {
  const projectConfig = new Conf<ExtensionsConfigSchema>({
    projectName,
  });
  consola.debug(projectConf.name, {
    projectConfig,
  });
  return projectConfig;
}

function confFolderPath(projectName: string): string {
  const projectConfig = projectConf(projectName);
  return path.dirname(projectConfig.path);
}

// Temporary path an extension archive is written to before registerExtensionFile places it
function extensionPartFilePath(projectName: string, filename: string): string {
  return path.join(confFolderPath(projectName), `${sanitize(filename)}.part`);
}

function extensionsConf(projectName: string): ExtensionsConfigSchema["extensions"] {
  const projectConfig = projectConf(projectName);
  // Read-only: concurrent app instances share this file and racing writes fail on Windows (EPERM)
  return projectConfig.get("extensions", {});
}

function addExtensionToConf(
  projectName: string,
  { extensionId, extensionPath }: { extensionId: string; extensionPath: string },
): void {
  const projectConfig = projectConf(projectName);
  projectConfig.set(`extensions.${extensionId}.path`, extensionPath);
}

function extensionPathFromConf(projectName: string, extensionId: string): string | undefined {
  const projectConfig = projectConf(projectName);
  return projectConfig.get(`extensions.${extensionId}.path`);
}

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function removeExtensionFromConf(projectName: string, extensionId: string): Promise<void> {
  const projectConfig = projectConf(projectName);
  const extensionArchivePath = extensionPathFromConf(projectName, extensionId);
  if (extensionArchivePath !== undefined) {
    try {
      await unlink(extensionArchivePath);
      consola.info(`${extensionArchivePath} was deleted`);
    } catch (error) {
      if (!isMissingFileError(error)) {
        throw error;
      }
      consola.warn(`${extensionArchivePath} was already deleted`);
    }
  }
  projectConfig.delete(`extensions.${extensionId}`);
  consola.info(`${extensionId} was deleted from ${projectName} config`);
}

interface ExtensionMetadata {
  id: string;
  name?: unknown;
  [key: string]: unknown;
}

function isExtensionMetadata(value: unknown): value is ExtensionMetadata {
  return (
    typeof value === "object" && value !== null && "id" in value && typeof value.id === "string"
  );
}

async function readArchiveMetadata(file: string): Promise<ExtensionMetadata> {
  const StreamZipAsync = StreamZip.async;
  const zip = new StreamZipAsync({ file, storeEntries: true });
  try {
    const metadataJson = await zip.entryData("metadata.json");
    const parsedMetadata: unknown = JSON.parse(metadataJson.toString("utf8"));
    if (!isExtensionMetadata(parsedMetadata)) {
      throw new TypeError("metadata.json does not match the expected ExtensionMetadata shape");
    }
    return parsedMetadata;
  } finally {
    // Release the file handle before the archive is moved (Windows refuses to move open files)
    await zip.close();
  }
}

// <name>-<id>.vext, or <id>.vext when the name equals the id or is missing
function extensionArchiveName({ id, name }: ExtensionMetadata): string {
  const safeId = sanitize(id);
  if (safeId === "") {
    throw new TypeError(`Extension id "${id}" is not a valid file name`);
  }
  let safeName = "";
  if (typeof name === "string" && name !== id) {
    safeName = sanitize(name);
  }
  if (safeName === "") {
    return `${safeId}.vext`;
  }
  return `${safeName}-${safeId}.vext`;
}

// Deletes a file, ignoring a missing one; cleanup failures must not fail the registration
async function deleteArchive(archivePath: string): Promise<void> {
  try {
    await unlink(archivePath);
    consola.info(`${archivePath} was deleted`);
  } catch (error) {
    if (!isMissingFileError(error)) {
      consola.warn(`${archivePath} could not be deleted`, error);
    }
  }
}

// Windows and macOS file systems ignore case: paths differing only in case are one file
function comparablePath(filePath: string): string {
  const resolvedPath = path.resolve(filePath);
  if (process.platform === "win32" || process.platform === "darwin") {
    return resolvedPath.toLowerCase();
  }
  return resolvedPath;
}

// Deletes the .vext files of the conf folder that no conf entry references
async function deleteOrphanArchives(projectName: string): Promise<void> {
  const confFolder = confFolderPath(projectName);
  const referencedPaths = new Set(
    Object.values(extensionsConf(projectName)).map(({ path: archivePath }) =>
      comparablePath(archivePath),
    ),
  );
  const fileNames = await readdir(confFolder);
  const orphanPaths = fileNames
    .filter((fileName) => fileName.endsWith(".vext"))
    .map((fileName) => path.resolve(confFolder, fileName))
    .filter((archivePath) => !referencedPaths.has(comparablePath(archivePath)));
  await Promise.all(
    orphanPaths.map(async (archivePath) => {
      await deleteArchive(archivePath);
    }),
  );
}

// Reads the metadata and archive name of a temporary archive, deleting it when either is invalid
async function readTempArchive(
  tempFile: string,
): Promise<{ metadata: ExtensionMetadata; archiveName: string }> {
  try {
    const metadata = await readArchiveMetadata(tempFile);
    return { metadata, archiveName: extensionArchiveName(metadata) };
  } catch (error) {
    await deleteArchive(tempFile);
    throw error;
  }
}

// Moves the temporary archive to <confFolder>/<name>-<id>.vext and registers it.
// Then deletes the archive previously registered for this id and the orphan archives.
// Returns the final archive path.
async function registerExtensionFile(projectName: string, tempFile: string): Promise<string> {
  const { metadata, archiveName } = await readTempArchive(tempFile);
  const archivePath = path.join(confFolderPath(projectName), archiveName);
  await rename(tempFile, archivePath);
  const previousArchivePath = extensionPathFromConf(projectName, metadata.id);
  addExtensionToConf(projectName, { extensionId: metadata.id, extensionPath: archivePath });
  if (
    previousArchivePath !== undefined &&
    comparablePath(previousArchivePath) !== comparablePath(archivePath)
  ) {
    await deleteArchive(previousArchivePath);
  }
  await deleteOrphanArchives(projectName);
  return archivePath;
}

export {
  addExtensionToConf,
  confFolderPath,
  extensionPartFilePath,
  extensionPathFromConf,
  extensionsConf,
  projectConf,
  registerExtensionFile,
  removeExtensionFromConf,
};
