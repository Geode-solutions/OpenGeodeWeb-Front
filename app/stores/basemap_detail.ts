import { type DetailMap, useDetailMap } from "./basemap_helpers/detail_map.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { defineViewerStore } from "@ogw_internal/stores/viewers/viewer_scope";
import { until } from "@vueuse/core";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useBasemapViewer } from "./basemap_helpers/viewer.js";
import { useDetailLayers } from "./basemap_helpers/detail_layers.js";
import { useDetailRefresh } from "./basemap_helpers/detail_refresh.js";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useViewersStore } from "@ogw_front/stores/viewers";
import { viewKey } from "@ogw_front/stores/topography_helpers/ground_view";

// When the camera rests, the visible area of the basemap at the zoom of the screen
function setupBasemapDetailStore(
  viewerId: ViewerId,
): Pick<DetailMap, "attribution" | "detailId" | "downloading"> {
  const basemapStore = useBasemapStore();
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const viewersStore = useViewersStore();
  const topographyStore = useTopographyStore();
  const { discardMap } = useBasemapViewer();
  const detail = useDetailMap(viewerId);
  const { detailId, attribution, downloading, newRefresh, forget, clear } = detail;
  const layers = useDetailLayers(viewerId, detail);
  const { scheduleRefresh, onCameraChange, prepare } = useDetailRefresh(viewerId, detail, layers);

  watch(() => viewKey(viewerId), onCameraChange);
  // The ground is not at the height of the data: shown or hidden, the same view looks at another area
  watch(() => [topographyStore.shownGround, topographyStore.shown], scheduleRefresh);
  watch(
    () => hybridViewerStore.is_moving,
    (moving) => {
      if (moving) {
        // The result of a refresh started before the move is obsolete
        newRefresh();
      } else {
        scheduleRefresh();
      }
    },
  );
  // A new base (data changed, maps rebuilt) drops the detail, then a new one is built for it once the
  // Camera rests. Draped on other data, the detail stays: the viewer drapes it with its base
  watch(
    () => basemapStore.basemapId,
    async (id) => {
      await clear();
      if (id !== undefined) {
        scheduleRefresh();
      }
    },
  );
  watch(() => JSON.stringify(basemapStore.layersParams()), layers.syncLayers);
  // A detail dropped for a missing map, or built while the maps changed, is built again
  watch(() => basemapStore.maps.join(","), scheduleRefresh);

  // A new ground waits for the sharp map of the view
  topographyStore.coverGround({
    prepare: async (ground, isAwaited) => {
      await until(() => basemapStore.downloading).toBe(false);
      if (isAwaited()) {
        await prepare(ground, isAwaited);
      }
    },
    drop: scheduleRefresh,
    // With its base
    drape: async () => {
      await Promise.resolve();
    },
  });

  // A new project: the viewer and the back are already cleared, nothing is requested
  basemapStore.$onAction(({ name }) => {
    if (name === "reset") {
      forget();
    }
  });

  // The detail of a closed viewer is deleted with it. Every viewer closed at once (none is listed any more) means
  // That the viewer and the back start over: nothing is requested
  onScopeDispose(() => {
    const id = detailId.value;
    forget();
    if (id !== undefined && viewersStore.viewers.length > 0) {
      void discardMap(id, true);
    }
  });

  return { detailId, attribution, downloading };
}

// Each viewer follows its own camera: the detail is built for what it shows
const { use: useBasemapDetailStore } = defineViewerStore("basemapDetail", setupBasemapDetailStore);

export { useBasemapDetailStore };
