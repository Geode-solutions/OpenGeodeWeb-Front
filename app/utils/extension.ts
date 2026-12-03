// Node.js imports

// Third party imports

// Local imports
import type { AuthToken, ExtensionName, PackageVersion, Port } from "@ogw_front/types/server";
import type { FileName, Url } from "@ogw_front/types/files";
import type { RegisterableStore, useAppStore } from "@ogw_front/stores/app";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { Microservice } from "@ogw_front/stores/infra";
import { authorizationHeaders } from "@ogw_front/utils/auth_headers";
import { consola } from "consola";
import { isCloudMode } from "@ogw_front/utils/stores";
import opengeodeweb_front_schemas from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";

interface ExtensionDescriptor {
  id: ExtensionId;
  name: ExtensionName;
  version: PackageVersion;
  frontendContent: string;
  port: Port;
  serverPort?: Port;
}

interface DownloadExtensionParams {
  url: Url;
  extensionFileName: FileName;
}

type AppStoreInstance = ReturnType<typeof useAppStore>;
type ExtensionModuleType = Awaited<ReturnType<AppStoreInstance["loadExtension"]>>;
interface RegisteredExtension {
  name: ExtensionName;
  version: PackageVersion;
  extensionModule: ExtensionModuleType;
}

async function uploadExtension(file: File): Promise<void> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const appStore = useAppStore();
  await appStore.upload(file);
}

// `authToken` is the user's Firebase ID token: running the extensions spawns their processes
async function runExtensions(
  authToken?: AuthToken,
): Promise<{ extensionsArray: ExtensionDescriptor[] }> {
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
    headers: authorizationHeaders(authToken),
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

function isMicroservice(store: RegisterableStore): store is RegisterableStore & Microservice {
  return typeof store.connect === "function";
}

async function registerRunningExtensions(authToken?: AuthToken): Promise<RegisteredExtension[]> {
  const { useAppStore } = await import("@ogw_front/stores/app");
  const { useInfraStore } = await import("@ogw_front/stores/infra");
  const appStore = useAppStore();
  const infraStore = useInfraStore();
  const { extensionsArray } = await runExtensions(authToken);
  return Promise.all(
    extensionsArray.map(async (extension: ExtensionDescriptor) => {
      const { id, name, version, frontendContent, port, serverPort } = extension;
      const blob = new Blob([frontendContent], {
        type: "application/javascript",
      });
      const blobUrl = URL.createObjectURL(blob);
      const extensionModule = await appStore.loadExtension(
        blobUrl,
        String(port),
        serverPort?.toString(),
      );
      consola.info("[ExtensionManager] Extension loaded:", id);
      const storeFactory = extensionModule.metadata.store;
      const store = storeFactory();
      appStore.registerStore(store);
      consola.info("[ExtensionManager] Store registered:", store.$id);
      // Extension-provided stores are expected to satisfy the fuller
      // Microservice contract (connect, etc.) even though the loader's own
      // RegisterableStore type only models what app.ts itself needs.
      if (isMicroservice(store)) {
        infraStore.register_microservice(store);
      } else {
        consola.warn("[ExtensionManager] Store does not implement Microservice:", store.$id);
      }
      return {
        name,
        version,
        extensionModule,
      };
    }),
  );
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

  // Get the store if it exists
  const storeFactory = extensionData.metadata?.store;
  if (storeFactory !== undefined) {
    const store = storeFactory();
    // Stop the microservice if possible
    if (store.kill) {
      await store.kill();
    }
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
