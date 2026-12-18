import type { ExtensionContext, ExtensionRuntime } from "./extension_host.js";
import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { FilePath } from "@ogw_front/types/files";
import { consola } from "consola";

interface ExtensionMetadata {
  id: ExtensionId;
  apiVersion?: string;
  [key: string]: unknown;
}

interface ExtensionModule {
  metadata: ExtensionMetadata;
  install: (api: unknown, backendPath?: FilePath) => Promise<void>;
  uninstall?: () => void | Promise<void>;
  [key: string]: unknown;
}

interface ExtensionData {
  module: ExtensionModule;
  id: ExtensionId;
  path: FilePath;
  backendPath: FilePath | undefined;
  loadedAt: string;
  metadata: ExtensionMetadata;
  enabled: boolean;
  runtime: ExtensionRuntime;
}

async function transformBlobUrl(path: FilePath, runtime: ExtensionRuntime): Promise<string> {
  if (!path.startsWith("blob:")) {
    return path;
  }
  const response = await fetch(path);
  const code = await response.text();
  const transformedCode = runtime.transformCode(code);

  const newBlob = new Blob([transformedCode], {
    type: "application/javascript",
  });
  return URL.createObjectURL(newBlob);
}

async function importRawModule(
  path: FilePath,
  runtime: ExtensionRuntime,
): Promise<ExtensionModule> {
  const finalURL = await transformBlobUrl(path, runtime);
  try {
    // oxlint-disable-next-line no-inline-comments, no-unsafe-assignment
    const extensionModule: ExtensionModule = await import(/* @vite-ignore */ finalURL);
    return extensionModule;
  } finally {
    if (finalURL !== path && finalURL.startsWith("blob:")) {
      URL.revokeObjectURL(finalURL);
    }
  }
}

// The extension is built for exactly the API version of the host: no tolerance
function validateExtensionModule(
  extensionModule: ExtensionModule,
  context: ExtensionContext,
  apiVersion: string,
): void {
  const extensionId = extensionModule.metadata?.id;
  if (!extensionId) {
    throw new Error("Extension must have metadata.id");
  }

  if (extensionId !== context.id) {
    throw new Error(`Extension "${context.id}" declares the id "${extensionId}"`);
  }

  const declaredVersion = extensionModule.metadata.apiVersion;
  if (declaredVersion === undefined) {
    throw new Error(
      `Extension "${extensionId}" declares no API version, this app provides ${apiVersion}`,
    );
  }
  if (declaredVersion !== apiVersion) {
    throw new Error(
      `Extension "${extensionId}" built for API ${declaredVersion}, this app provides ${apiVersion}`,
    );
  }

  if (typeof extensionModule.install !== "function") {
    throw new TypeError("Extension must export an install function");
  }
}

// Imports the module through the transform of its runtime, and checks it is the one that was run
async function importExtensionModule(
  path: FilePath,
  context: ExtensionContext,
  apiVersion: string,
  runtime: ExtensionRuntime,
): Promise<ExtensionModule> {
  const extensionModule = await importRawModule(path, runtime);
  validateExtensionModule(extensionModule, context, apiVersion);
  return extensionModule;
}

function createExtensionData(
  extensionModule: ExtensionModule,
  path: FilePath,
  backendPath: FilePath | undefined,
  runtime: ExtensionRuntime,
): ExtensionData {
  return {
    module: extensionModule,
    id: extensionModule.metadata.id,
    path,
    backendPath,
    loadedAt: new Date().toISOString(),
    metadata: extensionModule.metadata,
    enabled: true,
    runtime,
  };
}

// A failing disposal must not hide the error that made the load fail
async function disposeAfterFailure(runtime: ExtensionRuntime, id: ExtensionId): Promise<void> {
  try {
    await runtime.dispose();
  } catch (error) {
    consola.error(`[AppStore] Failed to dispose the runtime of extension "${id}":`, error);
  }
}

// A failing uninstall is logged: the extension is removed all the same
async function uninstallExtension(
  extensionModule: ExtensionModule,
  id: ExtensionId,
): Promise<void> {
  try {
    await extensionModule.uninstall?.();
  } catch (error) {
    consola.error(`[AppStore] Extension "${id}" failed to uninstall:`, error);
  }
}

// A failing disposal is logged too
async function releaseExtension(extensionData: ExtensionData): Promise<void> {
  const { id, module: extensionModule, runtime } = extensionData;
  await uninstallExtension(extensionModule, id);
  await disposeAfterFailure(runtime, id);
}

export {
  createExtensionData,
  disposeAfterFailure,
  importExtensionModule,
  releaseExtension,
  uninstallExtension,
};
export type { ExtensionData, ExtensionMetadata, ExtensionModule };
