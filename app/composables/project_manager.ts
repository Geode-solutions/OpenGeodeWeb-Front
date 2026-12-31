import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import fileDownload from "js-file-download";

import type { CheckedProject } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { readProjectFile } from "@ogw_front/composables/project_manager_helpers/read";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { useAppStore } from "@ogw_front/stores/app";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// The name a project has on export, and on the back whatever the name of the imported file: the
// Server's name cleaning would turn a non-Latin name into one without its extension
const BACK_PROJECT_NAME = "project.vease";

async function exportProject(): Promise<{ result: Blob }> {
  const appStore = useAppStore();
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();
  const snapshot = await appStore.exportStores();
  const schema = back_schemas.opengeodeweb_back.export_project;
  const params = { snapshot, filename: BACK_PROJECT_NAME };
  const result = await backStore.request({ schema, params });
  fileDownload(result, BACK_PROJECT_NAME);
  feedbackStore.add_success("Project exported successfully");
  return { result };
}

// Loads a checked project in place of the open one
async function loadProject(file: File, project: CheckedProject): Promise<void> {
  const appStore = useAppStore();
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();

  // Sent in chunks, as Cloud Run refuses large requests.
  // Uploaded before the reset: if the upload fails, the open project is left as is.
  await backStore.upload(new File([file], BACK_PROJECT_NAME));

  await resetProject();

  const importProjectSchema = back_schemas.opengeodeweb_back.import_project;
  const params = { filename: BACK_PROJECT_NAME };
  await backStore.request({ schema: importProjectSchema, params });

  appStore.setSavedExtensions(project.saved);
  await restoreProject(project);

  for (const warning of project.warnings) {
    feedbackStore.add_warning(warning);
  }
  feedbackStore.add_success("Project imported successfully");
}

// Reads then loads a project: a file this app cannot open leaves the open project as is
async function importProject(file: File): Promise<void> {
  try {
    const project = await readProjectFile(file);
    await loadProject(file, project);
  } catch (error) {
    if (error instanceof ProjectFileError) {
      useFeedbackStore().add_error(0, "", "Project import", error.message);
    }
    throw error;
  }
}

export { exportProject, importProject, loadProject };
