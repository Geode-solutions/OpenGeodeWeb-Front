// Third party imports
import { vi } from "vitest";

// Local imports
import { useAppStore } from "@ogw_front/stores/app";

type LoadedModule = Awaited<ReturnType<ReturnType<typeof useAppStore>["loadExtension"]>>;

interface RunResponse {
  extensionsArray: {
    id: string;
    name: string;
    version: string;
    frontendContent: string;
    port: number;
  }[];
  failedExtensions: { id: string; message: string }[];
}

function descriptor(id: string): RunResponse["extensionsArray"][number] {
  return { id, name: id, version: "1.0.0", frontendContent: "", port: 5000 };
}

function loadedModule(id: string): LoadedModule {
  return {
    metadata: { id, store: () => ({ $id: id }) },
    install: vi.fn<() => Promise<void>>(),
  };
}

function markLoaded(id: string): void {
  const extensionModule = loadedModule(id);
  useAppStore().loadedExtensions.set(id, {
    module: extensionModule,
    id,
    path: `blob:${id}`,
    backendPath: undefined,
    loadedAt: "",
    metadata: extensionModule.metadata,
    enabled: true,
  });
}

export { descriptor, loadedModule, markLoaded };
export type { LoadedModule, RunResponse };
