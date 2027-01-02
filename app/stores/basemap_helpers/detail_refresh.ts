import { covers, stillSharp, suitsToo } from "@ogw_front/utils/visible_map_area";
import type { DetailLayers } from "./detail_layers.js";
import type { DetailMap } from "./detail_map.js";
import type { IsAwaited } from "@ogw_front/stores/topography_helpers/ground_covers";
import type { TopographyLayer } from "@ogw_front/stores/topography_helpers/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useBuildDetail } from "./detail_build.js";
import { useDebounceFn } from "@vueuse/core";
import { useDetailView } from "./detail_view.js";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useTopographyStore } from "@ogw_front/stores/topography";

interface DetailRefresh {
  // When the camera rests: a refresh waits for the last camera change
  scheduleRefresh: () => void;
  // A view leaving the detail would show it as a sharp patch in a blurred map: it goes at once,
  // The base alone is shown until the next detail
  onCameraChange: () => void;
  // At once for a ground not shown yet, until the detail of the view is there
  prepare: (ground: TopographyLayer, isAwaited: IsAwaited) => Promise<void>;
}

interface ComingGround {
  ground: TopographyLayer;
  isAwaited: IsAwaited;
}

const REST_DELAY_MILLISECONDS = 250;

// The visible area of the basemap at the zoom of the screen, built when the camera rests
function useDetailRefresh(
  viewerId: ViewerId,
  detail: DetailMap,
  layers: DetailLayers,
): DetailRefresh {
  const basemapStore = useBasemapStore();
  const hybridViewerStore = useHybridViewerStore(viewerId);
  const { viewportSize, currentView } = useDetailView(viewerId);
  const build = useBuildDetail(viewerId, detail, layers);
  const { shown, clear, newRefresh } = detail;
  const topographyStore = useTopographyStore();
  // The ground that waits for its detail: a refresh meanwhile is for it too
  let coming: ComingGround | undefined = undefined;
  const scope = getCurrentScope();

  function seenGround(): TopographyLayer | undefined {
    if (coming?.isAwaited() === true) {
      return coming.ground;
    }
    return topographyStore.shownGround;
  }

  async function refresh(): Promise<void> {
    if (scope?.active === false) {
      // The viewer was closed meanwhile: its stores must not be created again
      return;
    }
    const { grid, basemapId } = basemapStore;
    const size = viewportSize();
    const resting = !hybridViewerStore.is_moving && basemapStore.maps.length > 0;
    if (!resting || grid === undefined || basemapId === undefined || size === undefined) {
      return;
    }
    const { visibleArea, wanted, sharperNeeded } = currentView(grid, size, seenGround());
    if (visibleArea === undefined || !sharperNeeded) {
      await clear();
      return;
    }
    // Steps: the map shown is still right for this view, nothing to rebuild
    const view = { area: visibleArea, wanted };
    const isSame = shown.asked !== undefined && suitsToo(shown.asked, view);
    if (isSame || (shown.grid !== undefined && stillSharp(shown.grid, visibleArea, wanted))) {
      // What is still downloaded was for another view
      newRefresh();
      return;
    }
    await build({ grid, view, size });
  }

  async function refreshQuietly(): Promise<void> {
    try {
      await refresh();
    } catch (error) {
      // Request failures are shown by the request feedback; logged too, so a programming error
      // Is never hidden
      // oxlint-disable-next-line no-console -- no other channel for an error nobody awaits
      console.error("Basemap detail refresh failed", error);
    }
  }

  async function prepare(ground: TopographyLayer, isAwaited: IsAwaited): Promise<void> {
    coming = { ground, isAwaited };
    await refreshQuietly();
  }

  const debouncedRefresh = useDebounceFn(() => {
    void refreshQuietly();
  }, REST_DELAY_MILLISECONDS);

  function scheduleRefresh(): void {
    void debouncedRefresh();
  }

  function onCameraChange(): void {
    const { grid } = basemapStore;
    const size = viewportSize();
    if (shown.grid !== undefined && grid !== undefined && size !== undefined) {
      const { visibleArea } = currentView(grid, size, seenGround());
      if (visibleArea === undefined || !covers(shown.grid.bounds, visibleArea)) {
        void clear();
      }
    }
    scheduleRefresh();
  }

  return { scheduleRefresh, onCameraChange, prepare };
}

export { useDetailRefresh };
