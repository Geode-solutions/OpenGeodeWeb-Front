import type { ExtensionContext, ExtensionHost } from "./extension_host.js";
import {
  type ExtensionData,
  type ExtensionModule,
  createExtensionData,
  disposeAfterFailure,
  importExtensionModule,
  releaseExtension,
  uninstallExtension,
} from "./extension_module.js";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { FilePath } from "@ogw_front/types/files";
import { consola } from "consola";
import { killExtension } from "@ogw_front/utils/extension.js";
import { useFailedExtensions } from "./failed_extensions.js";

// oxlint-disable-next-line max-lines-per-function, max-statements
export function useAppExtensions(): {
  loadedExtensions: typeof loadedExtensions;
  setExtensionHost: typeof setExtensionHost;
  getExtension: typeof getExtension;
  isExtensionLoading: typeof isExtensionLoading;
  loadExtension: typeof loadExtension;
  getLoadedExtensions: typeof getLoadedExtensions;
  unloadExtension: typeof unloadExtension;
  toggleExtension: typeof toggleExtension;
  setExtensionEnabled: typeof setExtensionEnabled;
  getExtensionEnabled: typeof getExtensionEnabled;
} & ReturnType<typeof useFailedExtensions> {
  const loadedExtensions = ref<Map<ExtensionId, ExtensionData>>(new Map());
  const extensionHost = shallowRef<ExtensionHost | undefined>(undefined);
  // The ids being loaded: a second load would remove, when it fails, what the first registered
  const loadingExtensions = new Set<ExtensionId>();
  const failures = useFailedExtensions();

  function setExtensionHost(host: ExtensionHost): void {
    extensionHost.value = host;
  }

  function getExtension(id: ExtensionId): ExtensionData | undefined {
    return loadedExtensions.value.get(id);
  }

  function isExtensionLoading(id: ExtensionId): boolean {
    return loadingExtensions.has(id);
  }

  // An extension whose install fails is uninstalled: what it started must not keep running
  async function installExtension(
    host: ExtensionHost,
    path: FilePath,
    context: ExtensionContext,
    backendPath?: FilePath,
  ): Promise<ExtensionModule> {
    const runtime = host.createRuntime(context);
    let installing: ExtensionModule | undefined = undefined;
    try {
      const extensionModule = await importExtensionModule(path, context, host.apiVersion, runtime);
      installing = extensionModule;
      await extensionModule.install(runtime.api, backendPath);
      loadedExtensions.value.set(
        context.id,
        createExtensionData(extensionModule, path, backendPath, runtime),
      );
      consola.info(`[AppStore] Extension loaded successfully: ${context.id}`);
      return extensionModule;
    } catch (error) {
      if (installing !== undefined) {
        await uninstallExtension(installing, context.id);
      }
      await disposeAfterFailure(runtime, context.id);
      throw error;
    }
  }

  async function loadExtension(
    path: FilePath,
    context: ExtensionContext,
    backendPath?: FilePath,
  ): Promise<ExtensionModule> {
    try {
      const host = extensionHost.value;
      if (host === undefined) {
        throw new Error("Extension host not initialized");
      }
      if (loadedExtensions.value.has(context.id) || loadingExtensions.has(context.id)) {
        consola.warn(`[AppStore] Extension "${context.id}" is already loaded`);
        throw new Error(`Extension "${context.id}" is already loaded.`);
      }

      loadingExtensions.add(context.id);
      try {
        return await installExtension(host, path, context, backendPath);
      } finally {
        loadingExtensions.delete(context.id);
      }
    } catch (error) {
      consola.error(`[AppStore] Failed to load extension from ${path}:`, error);
      throw error;
    }
  }

  function getLoadedExtensions(): ExtensionData[] {
    return [...loadedExtensions.value.values()];
  }

  async function unloadExtension(extensionId: ExtensionId): Promise<boolean> {
    consola.info(`[AppStore] Unloading extension: ${extensionId}`);
    const extensionData = getExtension(extensionId);
    if (extensionData !== undefined) {
      await releaseExtension(extensionData);
    }
    await killExtension(extensionId);

    loadedExtensions.value.delete(extensionId);
    consola.info(`[AppStore] Extension unloaded: ${extensionId}`);
    return true;
  }

  function toggleExtension(extensionId: ExtensionId): boolean {
    const extensionData = getExtension(extensionId);
    if (!extensionData) {
      return false;
    }
    extensionData.enabled = !extensionData.enabled;
    consola.info(
      `[AppStore] Extension ${extensionData.enabled ? "enabled" : "disabled"}: ${extensionId}`,
    );
    return extensionData.enabled;
  }

  function setExtensionEnabled(extensionId: ExtensionId, enabled: boolean): boolean {
    const extensionData = getExtension(extensionId);
    if (!extensionData) {
      return false;
    }
    extensionData.enabled = enabled;
    consola.info(`[AppStore] Extension ${enabled ? "enabled" : "disabled"}: ${extensionId}`);
    return true;
  }

  function getExtensionEnabled(extensionId: ExtensionId): boolean {
    return getExtension(extensionId)?.enabled ?? false;
  }

  return {
    loadedExtensions,
    setExtensionHost,
    getExtension,
    isExtensionLoading,
    loadExtension,
    getLoadedExtensions,
    unloadExtension,
    toggleExtension,
    setExtensionEnabled,
    getExtensionEnabled,
    ...failures,
  };
}
