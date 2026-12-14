import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import fileDownload from "js-file-download";

import {
  projectFileName,
  readProjectFile,
} from "@ogw_front/composables/project_manager_helpers/read";
import type { CheckedProject } from "@ogw_front/utils/project_file/types";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { useAppStore } from "@ogw_front/stores/app";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

async function exportProject(): Promise<{ result: Blob }> {
  const appStore = useAppStore();
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();
  const snapshot = await appStore.exportStores();
  const schema = back_schemas.opengeodeweb_back.export_project;
  const defaultName = "project.vease";
  const params = { snapshot, filename: defaultName };
  const result = await backStore.request({ schema, params });
  fileDownload(result, defaultName);
  feedbackStore.add_success("Project exported successfully");
  return { result };
}

// Loads a checked project in place of the open one
async function loadProject(file: File, project: CheckedProject): Promise<void> {
  const appStore = useAppStore();
  const backStore = useBackStore();
  const feedbackStore = useFeedbackStore();

  await resetProject();

  const importProjectSchema = back_schemas.opengeodeweb_back.import_project;
  const form = new FormData();
  form.append("file", file, projectFileName(file));
  await backStore.request({ schema: importProjectSchema, params: form });

  appStore.setCarriedExtensions(project.carried);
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
