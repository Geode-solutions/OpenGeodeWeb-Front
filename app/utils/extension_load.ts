// Loads the extensions the server runs, each one bounded by a timeout: an extension that fails or
// Times out is disabled and reported, so it never blocks the app startup nor the other extensions.
import type { ExtensionName, PackageVersion, Port } from "@ogw_front/types/server";
import type { RegisterableStore, useAppStore } from "@ogw_front/stores/app";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { Microservice } from "@ogw_front/stores/infra";
import { consola } from "consola";
import { useFeedbackStore } from "@ogw_front/stores/feedback";

// Bounds the import, validation and install of each extension frontend
const EXTENSION_LOAD_TIMEOUT_MS = 30_000;
const MILLISECONDS_IN_SECOND = 1000;

interface ExtensionDescriptor {
  id: ExtensionId;
  name: ExtensionName;
  version: PackageVersion;
  frontendContent: string;
  port: Port;
  serverPort?: Port;
}

interface FailedExtensionDescriptor {
  id: ExtensionId;
  message: string;
}

interface RunExtensionsResult {
  extensionsArray: ExtensionDescriptor[];
  failedExtensions: FailedExtensionDescriptor[];
}

type AppStoreInstance = ReturnType<typeof useAppStore>;
type ExtensionModuleType = Awaited<ReturnType<AppStoreInstance["loadExtension"]>>;
interface RegisteredExtension {
  name: ExtensionName;
  version: PackageVersion;
  extensionModule: ExtensionModuleType;
}

function isMicroservice(store: RegisterableStore): store is RegisterableStore & Microservice {
  return typeof store.connect === "function";
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function extensionTimeoutMessage(id: ExtensionId): string {
  const seconds = EXTENSION_LOAD_TIMEOUT_MS / MILLISECONDS_IN_SECOND;
  return `Extension ${id} did not load within ${seconds} s`;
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

// A load still running at its timeout is kept: once loaded, the extension is accepted
// (loadExtension clears its failure), and a late failure replaces the timeout message
async function settleLateExtension(
  appStore: AppStoreInstance,
  id: ExtensionId,
  load: Promise<ExtensionModuleType>,
): Promise<void> {
  try {
    const extensionModule = await load;
    await registerExtensionStore(appStore, extensionModule);
    consola.info(`[ExtensionManager] Extension ${id} loaded after its timeout: accepted`);
  } catch (error) {
    appStore.addFailedExtension(id, errorMessage(error));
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
  const { promise: timeout, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => {
    reject(new Error(extensionTimeoutMessage(id)));
    void settleLateExtension(appStore, id, load);
  }, EXTENSION_LOAD_TIMEOUT_MS);
  try {
    return await Promise.race([load, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function registerExtension(
  appStore: AppStoreInstance,
  extension: ExtensionDescriptor,
): Promise<RegisteredExtension> {
  const { id, name, version } = extension;
  const extensionModule = await loadExtensionWithTimeout(appStore, extension);
  consola.info("[ExtensionManager] Extension loaded:", id);
  await registerExtensionStore(appStore, extensionModule);
  return { name, version, extensionModule };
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
