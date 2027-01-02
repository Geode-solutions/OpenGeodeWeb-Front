// Third party imports
import { promiseTimeout } from "@vueuse/core";
import { vi } from "vitest";

// Local imports
import { VIEWER, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { exportRegisteredStores } from "@ogw_front/stores/app_helpers/registry";
import { mockAs } from "@ogw_tests/utils";
import { restoreProject } from "@ogw_front/composables/project_manager_helpers/restore";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";
import { useViewersStore } from "@ogw_front/stores/viewers";

// What the project file keeps of the stores, as JSON
async function savedStores(): Promise<Record<string, { version: number; state: unknown }>> {
  const stores = [
    useDataStore(),
    useCrsStore(),
    useTopographyStore(),
    useViewersStore(),
    useTreeviewStore(VIEWER),
  ];
  const exported = await exportRegisteredStores(
    mockAs<Parameters<typeof exportRegisteredStores>[0]>(stores),
  );
  const project = JSON.stringify(exported);
  return mockAs<typeof exported>(JSON.parse(project));
}

interface ReopenOptions {
  option?: boolean;
  // How long the viewer takes to answer once it shows each data, in milliseconds
  restoring?: number;
}

// Opens the saved project in a new session, where the viewers are mocked again
async function reopen(
  saved: Awaited<ReturnType<typeof savedStores>>,
  { option = true, restoring = 0 }: ReopenOptions = {},
): Promise<ReturnType<typeof createTopographyMocks>> {
  const mocks = createTopographyMocks();
  await setupTopography(mocks, { option });
  await useDataStore().clear();
  const viewersStore = useViewersStore();
  viewersStore.closeEveryViewer = mockAs<typeof viewersStore.closeEveryViewer>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  viewersStore.importStores = mockAs<typeof viewersStore.importStores>(() => {
    viewersStore.contents = { [VIEWER]: [] };
  });
  useTreeviewStore(VIEWER).clear();
  const hybridViewerStore = useHybridViewerStore(VIEWER);
  hybridViewerStore.initHybridViewer = mockAs<typeof hybridViewerStore.initHybridViewer>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  const { addItem } = hybridViewerStore;
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(async (id: string) => {
    await addItem(id);
    await promiseTimeout(restoring);
  });
  const dataStyleStore = useDataStyleStore(VIEWER);
  dataStyleStore.applyAllStylesFromState = mockAs<typeof dataStyleStore.applyAllStylesFromState>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  useTopographyStore().reset();
  // As in the application, where the maps follow the data from the start
  useBasemapStore();
  const stores = Object.fromEntries(Object.entries(saved).map(([id, { state }]) => [id, state]));
  await restoreProject({ stores, extensions: {} });
  return mocks;
}

export { reopen, savedStores };
