// Node.js imports

// Third party imports

// Local imports
import type { FileName, Url } from "@ogw_front/types/files";
import {
  type RegisteredExtension,
  type RunExtensionsResult,
  loadRunningExtensions,
} from "@ogw_front/utils/extension_load";
import type { AuthToken } from "@ogw_front/types/server";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import { authorizationHeaders } from "@ogw_front/utils/auth_headers";
import { consola } from "consola";
import { isCloudMode } from "@ogw_front/utils/stores";
import opengeodeweb_front_schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

interface DownloadExtensionParams {
  url: Url;
  extensionFileName: FileName;
}

async function uploadExtension(file: File): Promise<void> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  await appStore.upload(file);
}

// The local app server checks the user's Firebase ID token: running the extensions spawns their processes on
// The user's machine. The one of a cloud instance requires the instance token, which the app store sends
function runExtensionsHeaders(authToken?: AuthToken): Record<string, string> {
  if (isCloudMode()) {
    return {};
  }
  return authorizationHeaders(authToken);
}

async function runExtensions(authToken?: AuthToken): Promise<RunExtensionsResult> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  const { projectFolderPath } = appStore;
  const { PROJECT: projectName } = useRuntimeConfig().public;
  const schema = isCloudMode()
    ? opengeodeweb_front_schemas.api.cloud.extensions.run
    : opengeodeweb_front_schemas.api.local.extensions.run;
  const params = {
    projectFolderPath,
    projectName,
  };
  const result = await appStore.request({
    schema,
    params,
    headers: runExtensionsHeaders(authToken),
  });
  return result;
}

async function downloadExtension({
  url,
  extensionFileName,
}: DownloadExtensionParams): Promise<unknown> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  const { PROJECT: projectName } = useRuntimeConfig().public;
  const schema = opengeodeweb_front_schemas.api.microservice.extensions.download;
  const params = {
    projectName,
    url,
    extensionFileName,
  };
  const result = await appStore.request({
    schema,
    params,
  });
  return result;
}

// Never rejects: an extension that fails or times out is disabled, the others still load
async function registerRunningExtensions(authToken?: AuthToken): Promise<RegisteredExtension[]> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  let runResult: RunExtensionsResult | undefined = undefined;
  try {
    runResult = await runExtensions(authToken);
  } catch (error) {
    consola.error("[ExtensionManager] Extensions could not be run:", error);
    useFeedbackStore().add_error(0, "", "Extension Error", "The extensions could not be started");
    return [];
  }
  return loadRunningExtensions(appStore, runResult);
}

async function importExtensionFile(
  file: File,
  authToken?: AuthToken,
): Promise<RegisteredExtension[]> {
  await uploadExtension(file);
  return registerRunningExtensions(authToken);
}

async function importExtensionURL(
  url: DownloadExtensionParams,
  authToken?: AuthToken,
): Promise<RegisteredExtension[]> {
  await downloadExtension(url);
  return registerRunningExtensions(authToken);
}

async function unloadExtension(extensionId: ExtensionId): Promise<boolean> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  consola.info("[ExtensionManager] Unloading extension:", extensionId);
  const extensionData = appStore.getExtension(extensionId);
  if (!extensionData) {
    consola.warn("[ExtensionManager] Extension not found:", extensionId);
    return false;
  }

  // Unload from AppStore
  await appStore.unloadExtension(extensionId);
  consola.info("[ExtensionManager] Extension unloaded:", extensionId);
  return true;
}

async function killExtension(extensionId: ExtensionId): Promise<unknown> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  const { projectFolderPath } = appStore;
  const { PROJECT: projectName } = useRuntimeConfig().public;
  const schema = opengeodeweb_front_schemas.api.local.extensions.kill;
  const params = {
    extensionId,
    projectFolderPath,
    projectName,
  };
  const result = await appStore.request({
    schema,
    params,
  });
  return result;
}
export {
  importExtensionFile,
  importExtensionURL,
  killExtension,
  registerRunningExtensions,
  runExtensions,
  unloadExtension,
  uploadExtension,
};
