import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// A style change no light setter follows (an attribute coloring, a loaded project) restyles the light entries
// From the stored styles
export function useLightRestyle(viewerId: ViewerId): {
  restyleLightItem: (dataId: DataId) => void;
  restyleLightItems: () => void;
} {
  const hybridViewerStore = useHybridViewerStore(viewerId);

  function restyleLightItem(dataId: DataId): void {
    hybridViewerStore.restyleItem(dataId);
  }

  function restyleLightItems(): void {
    hybridViewerStore.restyleItems();
  }

  return { restyleLightItem, restyleLightItems };
}
