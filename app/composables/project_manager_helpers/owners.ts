import type { ProjectOwners, VersionedStore } from "@ogw_front/utils/project_file/types";
import type { StoreId } from "@ogw_front/types/identifiers";
import { useAppStore } from "@ogw_front/stores/app";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The stores of the running app able to read a project
function projectOwners(): ProjectOwners {
  const appStore = useAppStore();
  // Created here so they read a project even if the app never used them
  const coreStores = [
    useDataStore(),
    useTreeviewStore(),
    useHybridViewerStore(),
    useDataStyleStore(),
    useCrsStore(),
    useBasemapStore(),
  ];
  const stores: Record<StoreId, VersionedStore> = {};
  for (const store of [...coreStores, ...appStore.stores]) {
    const { snapshotVersion, migrations } = store;
    if (store.exportStores !== undefined && snapshotVersion !== undefined) {
      stores[store.$id] = { snapshotVersion, ...(migrations !== undefined && { migrations }) };
    }
  }
  return { stores, extensions: appStore.extensionOwners() };
}

export { projectOwners };
