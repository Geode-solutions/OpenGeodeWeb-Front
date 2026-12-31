import { NOT_A_PROJECT, checkProject } from "@ogw_front/utils/project_file/check";
import type { CheckedProject } from "@ogw_front/utils/project_file/types";
import JSZip from "jszip";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";

const PROJECT_EXTENSION = ".vease";
const DEFAULT_PROJECT_NAME = `project${PROJECT_EXTENSION}`;
const SNAPSHOT_ENTRY = "snapshot.json";
const DATABASE_ENTRY = "project.db";

// A file without a name is a project
function projectFileName(file: File): string {
  return file.name.length > 0 ? file.name : DEFAULT_PROJECT_NAME;
}

// The text of snapshot.json, when the content is an intact archive holding a snapshot and a database
async function snapshotText(content: ArrayBuffer): Promise<string | undefined> {
  try {
    // A damaged entry would only be refused by the back, once the open project is reset
    const zip = await JSZip.loadAsync(content, { checkCRC32: true });
    const snapshot = zip.file(SNAPSHOT_ENTRY);
    if (snapshot === null || zip.file(DATABASE_ENTRY) === null) {
      return undefined;
    }
    const text = await snapshot.async("string");
    return text;
  } catch {
    return undefined;
  }
}

// The parsed snapshot.json of a project archive: an error reading the file itself goes through
async function readSnapshot(file: File): Promise<unknown> {
  const text = await snapshotText(await file.arrayBuffer());
  if (text === undefined) {
    throw new ProjectFileError(NOT_A_PROJECT);
  }
  try {
    const raw: unknown = JSON.parse(text);
    return raw;
  } catch {
    throw new ProjectFileError(NOT_A_PROJECT);
  }
}

// Reads, checks and upgrades a project file: changes nothing in the open project
async function readProjectFile(file: File): Promise<CheckedProject> {
  if (!projectFileName(file).toLowerCase().endsWith(PROJECT_EXTENSION)) {
    throw new ProjectFileError(`Uploaded file must be a ${PROJECT_EXTENSION}`);
  }
  const raw = await readSnapshot(file);
  return checkProject(raw, projectOwners());
}

export { readProjectFile };
