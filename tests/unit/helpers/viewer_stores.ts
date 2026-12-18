// Third party imports
import type { StoreGeneric } from "pinia";

// Local imports
import { type ViewerId, useViewersStore } from "@ogw_front/stores/viewers";
import { useAppStore } from "@ogw_front/stores/app";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

// The plugin registering the stores in the app store is not installed by the test pinia
function registerViewerStores(viewerIds: readonly ViewerId[]): void {
  const stores: StoreGeneric[] = [useViewersStore(), useCameraManagerStore()];
  for (const viewerId of viewerIds) {
    stores.push(
      useTreeviewStore(viewerId),
      useHybridViewerStore(viewerId),
      useDataStyleStore(viewerId),
    );
  }
  for (const store of stores) {
    useAppStore().registerStore(store);
  }
}

export { registerViewerStores };
