import { NOT_A_PROJECT, checkProject } from "@ogw_front/utils/project_file/check";
import type { CheckedProject } from "@ogw_front/utils/project_file/types";
import JSZip from "jszip";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { projectOwners } from "@ogw_front/composables/project_manager_helpers/owners";

const PROJECT_EXTENSION = ".vease";
const DEFAULT_PROJECT_NAME = `project${PROJECT_EXTENSION}`;
const SNAPSHOT_ENTRY = "snapshot.json";

// The name the project is uploaded with: a file without a name is a project
function projectFileName(file: File): string {
  return file.name.length > 0 ? file.name : DEFAULT_PROJECT_NAME;
}

// The parsed snapshot.json of a project archive
async function readSnapshot(file: File): Promise<unknown> {
  try {
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const entry = zip.file(SNAPSHOT_ENTRY);
    if (entry === null) {
      throw new ProjectFileError(NOT_A_PROJECT);
    }
    const raw: unknown = JSON.parse(await entry.async("string"));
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

export { projectFileName, readProjectFile };
