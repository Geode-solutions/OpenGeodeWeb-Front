// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import type {
  ExtensionContext,
  ExtensionHost,
  ExtensionRuntime,
} from "@ogw_front/stores/app_helpers/extension_host";
import type { RunExtensionsResult } from "@ogw_front/utils/extension_load";
import { useAppStore } from "@ogw_front/stores/app";

type RunResponse = RunExtensionsResult;
type LoadedModule = Awaited<ReturnType<ReturnType<typeof useAppStore>["loadExtension"]>>;
type ModuleMetadata = Pick<LoadedModule, "metadata">["metadata"];

interface FakeRuntime extends ExtensionRuntime {
  dispose: Mock<ExtensionRuntime["dispose"]>;
}

interface FakeHost {
  host: ExtensionHost;
  runtime: FakeRuntime;
  createRuntime: Mock<ExtensionHost["createRuntime"]>;
}

interface InstallRecord {
  api: unknown;
  backendPath: string | undefined;
}

const INSTALL_RECORDS = "extensionInstallRecords";
const MODULE_CALLS = "extensionModuleCalls";
const KILL_SCHEMA_ID = "api/local/extensions/kill";

function descriptor(id: string): RunResponse["extensionsArray"][number] {
  return { id, name: id, version: "1.0.0", frontendContent: "", port: 5000 };
}

function context(id: string): ExtensionContext {
  return { id, version: "1.0.0", port: "5000", serverPort: undefined };
}

function loadedModule(id: string): LoadedModule {
  return {
    metadata: { id },
    install: vi.fn<() => Promise<void>>(),
  };
}

function fakeRuntime(): FakeRuntime {
  return {
    api: { name: "api" },
    transformCode: vi.fn<(code: string) => string>((code) => code),
    dispose: vi.fn<ExtensionRuntime["dispose"]>(async () => {
      await Promise.resolve();
    }),
  };
}

function fakeHost(apiVersion: string): FakeHost {
  const runtime = fakeRuntime();
  const createRuntime = vi.fn<ExtensionHost["createRuntime"]>(() => runtime);
  return { host: { apiVersion, createRuntime }, runtime, createRuntime };
}

// A module `install` records the api and the back-end path it received; `installError` makes it throw.
// Its `uninstall` is recorded by `recordModuleCalls`.
function extensionModuleUrl(metadata: ModuleMetadata, installError?: string): string {
  const source = `
    export const metadata = ${JSON.stringify(metadata)};
    export async function install(api, backendPath) {
      if (${JSON.stringify(installError ?? "")}) {
        throw new Error(${JSON.stringify(installError ?? "")});
      }
      globalThis.${INSTALL_RECORDS} = { ...globalThis.${INSTALL_RECORDS}, [metadata.id]: { api, backendPath } };
    }
    export async function uninstall() {
      globalThis.${MODULE_CALLS}?.push("uninstall");
    }
  `;
  return `data:text/javascript,${encodeURIComponent(source)}`;
}

function isInstallRecords(value: unknown): value is Record<string, InstallRecord> {
  return typeof value === "object" && value !== null;
}

function installRecord(id: string): InstallRecord | undefined {
  const records: unknown = Reflect.get(globalThis, INSTALL_RECORDS);
  return isInstallRecords(records) ? records[id] : undefined;
}

// Records, in the order they happen, the disposal of the runtime and the requests of the app store
function recordUnloadCalls(runtime: FakeRuntime): string[] {
  const calls: string[] = [];
  runtime.dispose.mockImplementation(async () => {
    calls.push("dispose");
    await Promise.resolve();
  });
  vi.mocked(useAppStore().request).mockImplementation(async ({ schema }) => {
    calls.push(schema.$id === KILL_SCHEMA_ID ? "kill" : schema.$id);
    await Promise.resolve();
    return {};
  });
  return calls;
}

// Records, in the order they happen, the uninstall of a module from extensionModuleUrl and the disposal of the runtime
function recordModuleCalls(runtime: FakeRuntime): string[] {
  const calls: string[] = [];
  Reflect.set(globalThis, MODULE_CALLS, calls);
  runtime.dispose.mockImplementation(async () => {
    calls.push("dispose");
    await Promise.resolve();
  });
  return calls;
}

function clearInstallRecords(): void {
  Reflect.deleteProperty(globalThis, INSTALL_RECORDS);
  Reflect.deleteProperty(globalThis, MODULE_CALLS);
}

function markLoaded(
  id: string,
  runtime: ExtensionRuntime = fakeRuntime(),
  uninstall?: () => void | Promise<void>,
): void {
  const extensionModule = { ...loadedModule(id), uninstall };
  useAppStore().loadedExtensions.set(id, {
    module: extensionModule,
    id,
    path: `blob:${id}`,
    backendPath: undefined,
    loadedAt: "",
    metadata: extensionModule.metadata,
    enabled: true,
    runtime,
  });
}

export {
  clearInstallRecords,
  context,
  descriptor,
  extensionModuleUrl,
  fakeHost,
  fakeRuntime,
  installRecord,
  loadedModule,
  markLoaded,
  recordModuleCalls,
  recordUnloadCalls,
};
export type { FakeHost, FakeRuntime, LoadedModule, RunResponse };
