// Creates the backend: launches the local microservices, or launches / reaches the cloud service,
// Then connects every registered microservice. It drives the stores from outside, so the stores
// Only hold their own state and no store imports another one to orchestrate it.
import { type LaunchArgs, type Microservice, useInfraStore } from "@ogw_front/stores/infra";
import { clearCloudUrlParam, getCloudTokenParam, getCloudUrlParam } from "@ogw_front/utils/cloud";
import type { AuthToken } from "@ogw_front/types/server";
import { Status } from "@ogw_front/utils/status";
import type { Url } from "@ogw_front/types/files";
import { api_fetch } from "@ogw_internal/utils/api_fetch";
import { appMode } from "@ogw_shared/app_mode";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import cloud_api_schemas from "@geode/cloud-api/cloud_api_typed_schemas.js";
import { registerRunningExtensions } from "@ogw_front/utils/extension";
import { sendAppBaseUrl } from "@ogw_front/utils/app_base_url";
import { useAPIStore } from "@ogw_front/stores/api";
import { useAppStore } from "@ogw_front/stores/app";
import { useBackStore } from "@ogw_front/stores/back";
import { useCloudStore } from "@ogw_front/stores/cloud";

const CLOUD_PROJECT_FOLDER_PATH = "/project";

interface ElectronApi {
  electronAPI: {
    project_folder_path: (args: LaunchArgs) => void;
  };
}

declare global {
  // oxlint-disable-next-line no-var -- required for global augmentation
  var electronAPI: ElectronApi["electronAPI"];
}

// `authToken` is the user's Firebase ID token, sent with every request that spawns a process
async function launchLocalServices(authToken?: AuthToken): Promise<void> {
  const infraStore = useInfraStore();
  const appStore = useAppStore();
  await appStore.createProjectFolder();
  if (infraStore.app_mode === appMode.DESKTOP) {
    globalThis.electronAPI.project_folder_path({
      projectFolderPath: appStore.projectFolderPath,
    });
  }
  await sendAppBaseUrl();
  const launch_promises: Promise<unknown>[] = infraStore.microservices
    .filter((store: Microservice) => store.launch)
    .map(async (store: Microservice) => {
      const result = await store.launch?.(
        { projectFolderPath: appStore.projectFolderPath },
        authToken,
      );
      return result;
    });
  launch_promises.push(registerRunningExtensions(authToken));
  await Promise.all(launch_promises);
}

// Called once the infra store holds the token of the instance: its app server requires it
async function onCloudConnected(url: Url): Promise<void> {
  const appStore = useAppStore();
  useCloudStore().set_connected(true);
  useInfraStore().set_domain_name(url);
  appStore.set_project_folder_path(CLOUD_PROJECT_FOLDER_PATH);
  await sendAppBaseUrl();
}

// `authToken` is the user's Firebase ID token, checked by the Cloud API
async function launchCloud(authToken: AuthToken): Promise<unknown> {
  const cloudStore = useCloudStore();
  cloudStore.set_connecting();
  const { PROJECT, BRANCH } = useRuntimeConfig().public;
  const result = await useAPIStore().request(
    {
      schema: cloud_api_schemas.cloud_api.cloud.run,
      params: { project: PROJECT, branch: BRANCH },
      headers: { Authorization: `Bearer ${authToken}` },
    },
    {
      request_error_function: () => {
        cloudStore.set_connected(false);
      },
      response_function: async ({ url, token }) => {
        useInfraStore().set_microservices_token(token);
        await onCloudConnected(url);
      },
      response_error_function: () => {
        cloudStore.set_connected(false);
      },
    },
  );
  return result;
}

// Only the token of the link is sent, never one the infra store holds: without it, the service answers 401
// And the user is back to "Load the app"
async function connectExistingCloud(host: Url, token = getCloudTokenParam()): Promise<void> {
  const cloudStore = useCloudStore();
  cloudStore.set_connecting();
  const backStore = useBackStore();
  const headers: Record<string, string> = {};
  if (token !== undefined) {
    headers.Authorization = `Bearer ${token}`;
  }
  // Probe the candidate host directly so domain_name is only updated once the service answers.
  try {
    await api_fetch(
      {
        $id: backStore.$id,
        base_url: backStore.base_url_for(host),
        start_request: () => {
          backStore.start_request();
        },
        stop_request: () => {
          backStore.stop_request();
        },
      },
      {
        schema: back_schemas.opengeodeweb_back.ping,
        headers,
        log_success: false,
        // Not only the Authorization rule: without #cloud_token no header is set, and the last host's token must not go here
        send_instance_token: false,
      },
    );
  } catch (error) {
    cloudStore.set_connected(false);
    throw error;
  }
  // Without one in the link, a token of the last host is dropped: it must not go to this one
  useInfraStore().set_microservices_token(token);
  await onCloudConnected(host);
}

// Reuses the running service given by `?cloud_url=` when present, otherwise launches a new one.
// The param is single use: it is cleared whatever the outcome, so a retry launches a new service.
async function startCloud(authToken?: AuthToken): Promise<void> {
  const existing_host = getCloudUrlParam();
  if (existing_host === undefined) {
    if (authToken === undefined) {
      throw new Error("Launching a cloud service requires an authenticated user");
    }
    await launchCloud(authToken);
    return;
  }
  try {
    await connectExistingCloud(existing_host);
  } finally {
    clearCloudUrlParam();
  }
}

async function createBackend(authToken?: AuthToken): Promise<void> {
  const infraStore = useInfraStore();
  if (infraStore.status === Status.CREATED) {
    return;
  }
  await navigator.locks.request("infra.create_backend", async () => {
    if (infraStore.status === Status.CREATED) {
      return;
    }
    infraStore.set_status(Status.CREATING);
    try {
      if (infraStore.app_mode === appMode.CLOUD) {
        await startCloud(authToken);
      } else {
        await launchLocalServices(authToken);
      }
    } catch (error) {
      // Back to the "Load the app" button so the user is not stuck on the loading screen.
      infraStore.set_status(Status.NOT_CREATED);
      throw error;
    }
    infraStore.set_status(Status.CREATED);
    await infraStore.create_connection();
  });
}

export { connectExistingCloud, createBackend, launchCloud, startCloud };
