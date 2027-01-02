import type { ProjectOwners, VersionedStore } from "@ogw_front/utils/project_file/types";
import type { StoreId } from "@ogw_front/types/identifiers";
import { useAppStore } from "@ogw_front/stores/app";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewersStore } from "@ogw_front/stores/viewers";
import { viewerStoreOwner } from "@ogw_internal/stores/viewers/viewer_scope";

// The stores of the running app able to read a project
function projectOwners(): ProjectOwners {
  const appStore = useAppStore();
  // Created here so they read a project even if the app never used them
  const coreStores = [
    useDataStore(),
    useViewersStore(),
    useCrsStore(),
    useBasemapStore(),
    useTopographyStore(),
    useCameraManagerStore(),
  ];
  const stores: Record<StoreId, VersionedStore> = {};
  for (const store of [...coreStores, ...appStore.stores]) {
    const { snapshotVersion, migrations } = store;
    if (store.exportStores !== undefined && snapshotVersion !== undefined) {
      stores[store.$id] = { snapshotVersion, ...(migrations !== undefined && { migrations }) };
    }
  }
  return { stores, onDemand: viewerStoreOwner, extensions: appStore.extensionOwners() };
}

export { projectOwners };
