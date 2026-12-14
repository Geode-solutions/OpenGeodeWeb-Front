// Loads the extensions the server runs, each one bounded by a timeout.
// A failing or slow extension is disabled and reported.
// It never blocks the app startup nor the other extensions.
import type { ExtensionName, PackageVersion } from "@ogw_front/types/server";
import type {
  LocalExtensionsRunResponse,
  LocalExtensionsRunResponseExtensionsArray,
} from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import type { RegisterableStore, useAppStore } from "@ogw_front/stores/app";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { Microservice } from "@ogw_front/stores/infra";
import { consola } from "consola";
import { errorMessage } from "@ogw_shared/utils/error_message.js";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { withLateTimeout } from "@ogw_shared/utils/late_timeout.js";

// Bounds the import, validation and install of each extension frontend
const EXTENSION_LOAD_TIMEOUT_MS = 30_000;

// The cloud run response is the local one without serverPort
type ExtensionDescriptor = LocalExtensionsRunResponseExtensionsArray;
type RunExtensionsResult = Pick<LocalExtensionsRunResponse, "extensionsArray" | "failedExtensions">;

type AppStoreInstance = ReturnType<typeof useAppStore>;
type ExtensionModuleType = Awaited<ReturnType<AppStoreInstance["loadExtension"]>>;
interface RegisteredExtension {
  id: ExtensionId;
  name: ExtensionName;
  version: PackageVersion;
  extensionModule: ExtensionModuleType;
}

function isMicroservice(store: RegisterableStore): store is RegisterableStore & Microservice {
  return typeof store.connect === "function";
}

// Disables the extension: the user is told, and the app store keeps why for the extension panel
function recordFailedExtension(appStore: AppStoreInstance, id: ExtensionId, message: string): void {
  consola.error(`[ExtensionManager] Extension ${id} failed to load:`, message);
  appStore.addFailedExtension(id, message);
  useFeedbackStore().add_error(
    0,
    "",
    "Extension Error",
    `Extension ${id} failed to load and was disabled`,
  );
}

// Registers the store of a loaded extension, and its microservice
async function registerExtensionStore(
  appStore: AppStoreInstance,
  extensionModule: ExtensionModuleType,
): Promise<void> {
  const { useInfraStore } = await import("@ogw_front/stores/infra");
  const storeFactory = extensionModule.metadata.store;
  const store = storeFactory();
  appStore.registerStore(store);
  consola.info("[ExtensionManager] Store registered:", store.$id);
  // Extension-provided stores are expected to satisfy the fuller
  // Microservice contract (connect, etc.) even though the loader's own
  // RegisterableStore type only models what app.ts itself needs.
  if (isMicroservice(store)) {
    useInfraStore().register_microservice(store);
  } else {
    consola.warn("[ExtensionManager] Store does not implement Microservice:", store.$id);
  }
}

function isFailedExtension(appStore: AppStoreInstance, id: ExtensionId): boolean {
  return appStore.getFailedExtensions().some((failure) => failure.id === id);
}

// A load still running at its timeout goes on, while the extension is listed as failed.
// Once loaded, it is accepted, unless the user removed the failed extension meanwhile.
// A late back-end is killed instead, since the client never got its port.
// Here the back-end already runs, so keeping the extension costs nothing.
// A late failure replaces the timeout message.
async function settleLateExtension(
  appStore: AppStoreInstance,
  id: ExtensionId,
  load: Promise<ExtensionModuleType>,
  timeoutMessage: string,
): Promise<void> {
  // Recorded before the load can settle, so that only a removal by the user clears it
  appStore.addFailedExtension(id, timeoutMessage);
  try {
    const extensionModule = await load;
    if (!isFailedExtension(appStore, id)) {
      consola.info(`[ExtensionManager] Extension ${id} loaded after its removal: unloading it`);
      await appStore.unloadExtension(id);
      return;
    }
    appStore.clearFailedExtension(id);
    await registerExtensionStore(appStore, extensionModule);
    consola.info(`[ExtensionManager] Extension ${id} loaded after its timeout: accepted`);
  } catch (error) {
    if (isFailedExtension(appStore, id)) {
      appStore.addFailedExtension(id, errorMessage(error));
    }
  }
}

// Imports, validates and installs the extension module, or rejects once the timeout is over
async function loadExtensionWithTimeout(
  appStore: AppStoreInstance,
  extension: ExtensionDescriptor,
): Promise<ExtensionModuleType> {
  const { id, frontendContent, port, serverPort } = extension;
  const blob = new Blob([frontendContent], { type: "application/javascript" });
  const blobUrl = URL.createObjectURL(blob);
  const load = appStore.loadExtension(blobUrl, String(port), serverPort?.toString());
  const extensionModule = await withLateTimeout(load, {
    milliseconds: EXTENSION_LOAD_TIMEOUT_MS,
    description: `Extension ${id} did not load`,
    onLate: async (lateLoad, timeoutError) => {
      await settleLateExtension(appStore, id, lateLoad, timeoutError.message);
    },
  });

  return extensionModule;
}

async function registerExtension(
  appStore: AppStoreInstance,
  extension: ExtensionDescriptor,
): Promise<RegisteredExtension> {
  const { id, name, version } = extension;
  const extensionModule = await loadExtensionWithTimeout(appStore, extension);
  consola.info("[ExtensionManager] Extension loaded:", id);
  // A reinstalled extension that had failed is no longer listed as failed
  appStore.clearFailedExtension(id);
  await registerExtensionStore(appStore, extensionModule);
  return { id, name, version, extensionModule };
}

// Resolves to the extensions newly registered; never rejects
async function loadRunningExtensions(
  appStore: AppStoreInstance,
  { extensionsArray, failedExtensions }: RunExtensionsResult,
): Promise<RegisteredExtension[]> {
  // The server runs every extension again after an import: those already loaded are kept as is
  for (const { id, message } of failedExtensions) {
    if (appStore.getExtension(id) === undefined) {
      recordFailedExtension(appStore, id, message);
    } else {
      // For example Windows refuses to overwrite the backend executable of a running extension
      consola.warn("[ExtensionManager] Ignoring server failure of loaded extension:", id, message);
    }
  }
  const toLoad = extensionsArray.filter(({ id }) => appStore.getExtension(id) === undefined);
  const results = await Promise.allSettled(
    toLoad.map(async (extension) => {
      try {
        return await registerExtension(appStore, extension);
      } catch (error) {
        recordFailedExtension(appStore, extension.id, errorMessage(error));
        throw error;
      }
    }),
  );
  return results.filter((result) => result.status === "fulfilled").map((result) => result.value);
}

export { EXTENSION_LOAD_TIMEOUT_MS, loadRunningExtensions };
export type { ExtensionDescriptor, RegisteredExtension, RunExtensionsResult };
