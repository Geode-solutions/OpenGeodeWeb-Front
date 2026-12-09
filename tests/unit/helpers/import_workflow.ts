// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

type AnyCall = (...args: unknown[]) => unknown;

interface ImportStoreMocks {
  calls: string[];
  request: Mock;
  applyDefaultStyle: Mock;
  addDataStyle: Mock;
  remoteRender: Mock;
  addHybridItem: Mock;
}

// Mocks the stores an import goes through; `calls` records the order of their side effects
function mockImportStores(): ImportStoreMocks {
  const calls: string[] = [];
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore();
  const hybridViewerStore = useHybridViewerStore();
  const request = vi
    .fn<AnyCall>()
    .mockResolvedValue({ id: "brep_id", viewer_object_type: "model" });
  const applyDefaultStyle = vi.fn<AnyCall>().mockImplementation(() => {
    calls.push("style");
    return [];
  });
  const addDataStyle = vi.fn<AnyCall>();
  const remoteRender = vi.fn<AnyCall>();
  const addHybridItem = vi.fn<AnyCall>().mockImplementation(() => {
    calls.push("hybrid");
  });
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.item = mockAs<typeof dataStore.item>(
    vi.fn<AnyCall>().mockResolvedValue({ id: "brep_id", name: "cube" }),
  );
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(
    vi.fn<AnyCall>().mockImplementation(() => {
      calls.push("deregister");
    }),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(
    vi.fn<AnyCall>().mockImplementation(() => {
      calls.push("register");
    }),
  );
  dataStyleStore.applyDefaultStyle =
    mockAs<typeof dataStyleStore.applyDefaultStyle>(applyDefaultStyle);
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(addDataStyle);
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(remoteRender);
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(addHybridItem);
  return { calls, request, applyDefaultStyle, addDataStyle, remoteRender, addHybridItem };
}

// The data store answers `existing` before the import, then `all`
function stubData(existing: string[], all: string[]): void {
  const dataStore = useDataStore();
  dataStore.addItem = mockAs<typeof dataStore.addItem>(
    vi.fn<AnyCall>().mockResolvedValue(undefined),
  );
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn<AnyCall>().mockResolvedValue(false),
  );
  dataStore.allItems = mockAs<typeof dataStore.allItems>(
    vi
      .fn<AnyCall>()
      .mockResolvedValueOnce(existing.map((data_id) => ({ data_id })))
      .mockResolvedValue(all.map((data_id) => ({ data_id }))),
  );
}

// Mocks the stores a file import goes through, the back answering with `answer`
function mockFileImportStores(answer: unknown): { request: Mock; addHybridItem: Mock } {
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore();
  const hybridViewerStore = useHybridViewerStore();
  const request = vi.fn<AnyCall>().mockResolvedValue(answer);
  const addHybridItem = vi.fn<AnyCall>();
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.addItem = mockAs<typeof dataStore.addItem>(
    vi.fn<AnyCall>().mockResolvedValue(undefined),
  );
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn<AnyCall>().mockResolvedValue(true),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(vi.fn<AnyCall>());
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(vi.fn<AnyCall>());
  dataStyleStore.applyDefaultStyle = mockAs<typeof dataStyleStore.applyDefaultStyle>(
    vi.fn<AnyCall>(),
  );
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(addHybridItem);
  return { request, addHybridItem };
}

function isLoading(dataId: string): boolean | undefined {
  return useTreeviewStore()
    .items.flatMap((group) => group.children)
    .find((child) => child.id === dataId)?.loading;
}

export { isLoading, mockFileImportStores, mockImportStores, stubData };
export type { ImportStoreMocks };
