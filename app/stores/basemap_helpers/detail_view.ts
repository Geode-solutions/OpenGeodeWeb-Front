import {
  type GroundResolution,
  type MapBounds,
  groundPixelSize,
  mapResolution,
  needsSharperMap,
  screenPixelGroundSize,
  visibleMapArea,
} from "@ogw_front/utils/visible_map_area";
import { type ViewportSize, viewCamera, viewportSize } from "./viewport.js";
import back_schemas, {
  type BasemapBuildResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { heightsAround, visibleGround } from "@ogw_front/stores/topography_helpers/ground_view";
import type { BasemapGrid } from "./builds.js";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import type { TopographyLayer } from "@ogw_front/stores/topography_helpers/types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBackStore } from "@ogw_front/stores/back";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

// What a detail is built for: the maps it shows, the area it covers and the height it lies at
interface DetailArea {
  maps: MapStyle[];
  visibleArea: MapBounds;
  z: Coordinate;
}

interface CurrentView {
  visibleArea: MapBounds | undefined;
  wanted: GroundResolution;
  sharperNeeded: boolean;
}

const MAX_DETAIL_PIXELS = 4096;

interface DetailView {
  viewportSize: () => ViewportSize | undefined;
  // On the ground when there is one, else on the plane of the map
  currentView: (
    grid: BasemapGrid,
    size: ViewportSize,
    ground: TopographyLayer | undefined,
  ) => CurrentView;
  detailRequest: (
    area: Readonly<DetailArea>,
    size: ViewportSize,
  ) => Promise<BasemapBuildResponse | undefined>;
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useDetailView(viewerId: ViewerId): DetailView {
  const backStore = useBackStore();
  const crsStore = useCrsStore();
  const hybridViewerStore = useHybridViewerStore(viewerId);

  // What the screen shows of the base, and the ground size of one of its pixels
  function currentView(
    grid: BasemapGrid,
    size: ViewportSize,
    ground: TopographyLayer | undefined,
  ): CurrentView {
    const camera = viewCamera(viewerId);
    if (camera === undefined) {
      return { visibleArea: undefined, wanted: 0, sharperNeeded: false };
    }
    const { zScale } = hybridViewerStore;
    const height = size[1] ?? 1;
    let visibleArea: MapBounds | undefined = undefined;
    let wanted: GroundResolution = 0;
    if (ground?.project.heights === undefined) {
      const aspect = (size[0] ?? 1) / height;
      visibleArea = visibleMapArea(camera, aspect, grid.z * zScale, grid.bounds);
      wanted = screenPixelGroundSize(camera, height);
    } else {
      visibleArea = visibleGround(viewerId, ground, grid.bounds, grid.z);
      const heights = visibleArea && heightsAround(ground, visibleArea);
      wanted = groundPixelSize(camera, height, (heights?.lowest ?? grid.z) * zScale);
    }
    return { visibleArea, wanted, sharperNeeded: needsSharperMap(mapResolution(grid), wanted) };
  }

  // The visible area at about one map pixel per screen pixel, without margin
  async function detailRequest(
    { maps, visibleArea, z }: Readonly<DetailArea>,
    size: ViewportSize,
  ): Promise<BasemapBuildResponse | undefined> {
    const crs = crsStore.projectCrs;
    if (crs === undefined) {
      return undefined;
    }
    const response = await backStore.request({
      schema: back_schemas.opengeodeweb_back.basemap.build,
      params: {
        maps: [...maps],
        crs,
        bounds: visibleArea,
        z,
        margin: false,
        max_pixels: Math.min(MAX_DETAIL_PIXELS, Math.max(...size)),
      },
    });
    return response;
  }

  return { viewportSize: () => viewportSize(viewerId), currentView, detailRequest };
}

export { useDetailView };
