// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

function setupImportWorkflow(): {
  calls: string[];
  request: Mock;
  applyDefaultStyle: Mock;
  addDataStyle: Mock;
  remoteRender: Mock;
  addHybridItem: Mock;
} {
  const calls: string[] = [];
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore();
  const hybridViewerStore = useHybridViewerStore();
  const request = vi.fn().mockResolvedValue({ id: "brep_id", viewer_object_type: "model" });
  const applyDefaultStyle = vi.fn().mockImplementation(() => {
    calls.push("style");
    return [];
  });
  const addDataStyle = vi.fn();
  const remoteRender = vi.fn();
  const addHybridItem = vi.fn().mockImplementation(() => {
    calls.push("hybrid");
  });
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.item = mockAs<typeof dataStore.item>(
    vi.fn().mockResolvedValue({ id: "brep_id", name: "cube" }),
  );
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(
    vi.fn().mockImplementation(() => {
      calls.push("deregister");
    }),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(
    vi.fn().mockImplementation(() => {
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

function stubData(existing: string[], all: string[]): void {
  const dataStore = useDataStore();
  dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn().mockResolvedValue(false),
  );
  dataStore.allItems = mockAs<typeof dataStore.allItems>(
    vi
      .fn()
      .mockResolvedValueOnce(existing.map((dataId) => ({ data_id: dataId })))
      .mockResolvedValue(all.map((dataId) => ({ data_id: dataId }))),
  );
}

const SURFACE = { id: "surface", name: "surface", viewer_object_type: "mesh" };

function setupImportTree(): { request: Mock; addHybridItem: Mock } {
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore();
  const hybridViewerStore = useHybridViewerStore();
  const request = vi.fn().mockResolvedValue({ data: [SURFACE] });
  const addHybridItem = vi.fn();
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn().mockResolvedValue(true),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(vi.fn());
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(vi.fn());
  dataStyleStore.applyDefaultStyle = mockAs<typeof dataStyleStore.applyDefaultStyle>(vi.fn());
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(addHybridItem);
  return { request, addHybridItem };
}

function isLoading(dataId: string): boolean | undefined {
  return useTreeviewStore()
    .items.flatMap((group) => group.children)
    .find((child) => child.id === dataId)?.loading;
}

export { SURFACE, isLoading, setupImportTree, setupImportWorkflow, stubData };
