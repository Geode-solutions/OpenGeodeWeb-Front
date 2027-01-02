import type { BuiltDetail, DetailLayers } from "./detail_layers.js";
import type { DetailMap, DetailRefreshNumber } from "./detail_map.js";
import { type ViewedMap, suitsToo } from "@ogw_front/utils/visible_map_area";
import type { BasemapGrid } from "./builds.js";
import type { BasemapId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewportSize } from "./viewport.js";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useBasemapViewer } from "./viewer.js";
import { useDetailView } from "./detail_view.js";

interface DetailToBuild {
  grid: BasemapGrid;
  view: ViewedMap;
  size: ViewportSize;
}
type BuildDetail = (toBuild: DetailToBuild) => Promise<void>;

// The build for the last view: a view it suits too waits for it
interface RunningBuild {
  view: ViewedMap;
  maps: string;
  isObsolete: () => boolean;
  done: Promise<void>;
}

const DETAIL_NAME = "basemap detail";

// Builds the detail of a view for the basemap shown, unless a newer refresh or base came meanwhile
function useBuildDetail(viewerId: ViewerId, detail: DetailMap, layers: DetailLayers): BuildDetail {
  const basemapStore = useBasemapStore();
  const { discardMap } = useBasemapViewer();
  const { detailRequest } = useDetailView(viewerId);
  const { downloading, newRefresh, isObsolete } = detail;

  // Shown unless a newer refresh or base came while it was applied
  async function show(
    { response, asked }: BuiltDetail,
    basemapId: BasemapId,
    refreshNumber: DetailRefreshNumber,
  ): Promise<void> {
    let sentLayers = "";
    try {
      sentLayers = await basemapStore.applyBasemap(response, DETAIL_NAME, { basemapId, viewerId });
    } catch {
      // The request feedback already shows the error: the detail must not stay registered
      await discardMap(response.id, true);
      return;
    }
    if (isObsolete(refreshNumber, basemapId)) {
      await discardMap(response.id, true);
      return;
    }
    await layers.replaceDetail({ response, asked }, sentLayers);
  }

  async function download(
    { grid, view, size }: DetailToBuild,
    basemapId: BasemapId,
    refreshNumber: DetailRefreshNumber,
  ): Promise<void> {
    const { maps } = basemapStore;
    const response = await detailRequest({ maps, visibleArea: view.area, z: grid.z }, size);
    if (response === undefined) {
      return;
    }
    if (isObsolete(refreshNumber, basemapId)) {
      await discardMap(response.id, false);
    } else if (response.zoom <= grid.zoom) {
      await layers.rememberStep({ response, asked: view });
    } else {
      await show({ response, asked: view }, basemapId, refreshNumber);
    }
  }

  async function start(
    toBuild: DetailToBuild,
    basemapId: BasemapId,
    refreshNumber: DetailRefreshNumber,
  ): Promise<void> {
    downloading.value = true;
    try {
      await download(toBuild, basemapId, refreshNumber);
    } finally {
      // Else a newer refresh, or the next one, tells it
      if (!isObsolete(refreshNumber, basemapId)) {
        downloading.value = false;
      }
    }
  }

  let running: RunningBuild | undefined = undefined;

  function lastBuild(): RunningBuild | undefined {
    return running;
  }

  return async (toBuild): Promise<void> => {
    const { basemapId } = basemapStore;
    if (basemapId === undefined) {
      return;
    }
    const { view } = toBuild;
    const maps = basemapStore.maps.join(",");
    const last = lastBuild();
    if (last?.maps === maps && suitsToo(last.view, view) && !last.isObsolete()) {
      await last.done;
      return;
    }
    const refreshNumber = newRefresh();
    const done = start(toBuild, basemapId, refreshNumber);
    running = { view, maps, isObsolete: (): boolean => isObsolete(refreshNumber, basemapId), done };
    try {
      await done;
    } finally {
      if (running.done === done) {
        running = undefined;
      }
    }
  };
}

export { useBuildDetail };
