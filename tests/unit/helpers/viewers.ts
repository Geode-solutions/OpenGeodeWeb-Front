// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import { getActivePinia } from "pinia";
import { mockAs } from "@ogw_tests/utils";
import { registerViewerStoreDisposer } from "@ogw_internal/stores/viewers/viewer_scope";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";

// The stores of each viewer are faked: only what the viewers store calls on them
const fakeStores = new Map<string, Record<string, unknown>>();

function resolves(): () => Promise<void> {
  return vi.fn<() => Promise<void>>(async () => {
    await Promise.resolve();
  });
}

async function untilLoaded(_dataId: string, loading: Promise<void>): Promise<void> {
  await loading;
}

function fakeViewerStore(storeId: string, viewerId: string): Record<string, unknown> {
  const key = `${storeId}-${viewerId}`;
  const instance = fakeStores.get(key) ?? {
    $id: key,
    $dispose: vi.fn<() => void>(),
    zScale: 1,
    camera_options: {},
    selection: [],
    opened_views: [],
    addItem: resolves(),
    removeItem: vi.fn<() => void>(),
    closeView: vi.fn<() => void>(),
    untilLoaded: vi.fn<typeof untilLoaded>(untilLoaded),
    addDataStyle: resolves(),
    removeDataStyle: resolves(),
    applyDefaultStyle: resolves(),
    applyAllStylesFromState: resolves(),
    exportStores: vi.fn<() => object>(() => ({})),
    importStores: resolves(),
    importFilters: vi.fn<(filters: unknown) => void>(),
    applyAllFiltersFromState: resolves(),
    clear: resolves(),
    finalizeImportSelection: vi.fn<() => void>(),
    initHybridViewer: resolves(),
    remoteRender: resolves(),
  };
  fakeStores.set(key, instance);
  return instance;
}

const DATA_ID_LENGTH = 32;
const DATA_ID = "a".repeat(DATA_ID_LENGTH);

interface SentRequest {
  schema: { $id: string };
  params: Record<string, unknown>;
}

type Request = (request: SentRequest) => Promise<unknown>;

// The viewer answers create_viewer with a view of its own
function mockViewer(): Mock<Request> {
  const viewerStore = useViewerStore();
  const request = vi.fn<Request>(async (sent) => {
    await Promise.resolve();
    return { view_id: `view_${String(sent.params.viewer_id).replace("viewer_", "")}` };
  });
  viewerStore.request = mockAs<typeof viewerStore.request>(request);
  return request;
}

function sentTo(request: Mock<Request>, schema: { $id: string }): unknown[] {
  return request.mock.calls
    .filter(([sent]) => sent.schema.$id === schema.$id)
    .map(([sent]) => sent.params.viewer_id);
}

const DATA_ITEM = {
  data_id: DATA_ID,
  name: "data",
  geode_id: "geode",
  geode_object_type: "PointSet3D",
  viewer_object_type: "mesh",
} as const;

// The data is stored and registered in the viewer: the deletion from the project is spied
function mockData(): { deleteItem: Mock<(dataId: string) => Promise<void>> } {
  const dataStore = useDataStore();
  const item = DATA_ITEM;
  dataStore.addItem = mockAs<typeof dataStore.addItem>(
    vi.fn<() => Promise<string>>(async () => {
      await Promise.resolve();
      return DATA_ID;
    }),
  );
  dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
    vi.fn<() => Promise<boolean>>(async () => {
      await Promise.resolve();
      return true;
    }),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(resolves());
  dataStore.importStores = mockAs<typeof dataStore.importStores>(resolves());
  dataStore.item = mockAs<typeof dataStore.item>(
    vi.fn<() => Promise<typeof item>>(async () => {
      await Promise.resolve();
      return item;
    }),
  );
  dataStore.isRegistered = mockAs<typeof dataStore.isRegistered>(vi.fn<() => boolean>(() => true));
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(
    vi.fn<() => Promise<void>>(async () => {
      await Promise.resolve();
    }),
  );
  const deleteItem = vi.fn<(dataId: string) => Promise<void>>(async () => {
    await Promise.resolve();
  });
  dataStore.deleteItem = mockAs<typeof dataStore.deleteItem>(deleteItem);
  return { deleteItem };
}

// Stands for the disposal of the per-viewer store of the same name
function disposeFakeViewerStore(storeId: string, viewerId: string): void {
  const store = fakeViewerStore(storeId, viewerId);
  mockAs<() => void>(store.$dispose)();
  const pinia = getActivePinia();
  if (pinia) {
    Reflect.deleteProperty(pinia.state.value, `${storeId}-${viewerId}`);
  }
}

// The module of a per-viewer store (`useXxxStore`, disposed with the viewer) made of the fake stores
function fakeViewerStoreModule(name: string, storeId: string): Record<string, unknown> {
  registerViewerStoreDisposer((viewerId) => {
    disposeFakeViewerStore(storeId, viewerId);
  });
  return {
    [`use${name}Store`]: (viewerId: string): Record<string, unknown> =>
      fakeViewerStore(storeId, viewerId),
  };
}

export {
  fakeViewerStoreModule,
  DATA_ID,
  DATA_ITEM,
  disposeFakeViewerStore,
  fakeViewerStore,
  fakeStores,
  mockData,
  mockViewer,
  sentTo,
};
export type { Request };
