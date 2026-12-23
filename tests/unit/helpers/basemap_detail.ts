// Third party imports
import { vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const APPLY_ROUTE = viewer_schemas.opengeodeweb_viewer.mesh.apply_basemap.$id;
const LAYERS_ROUTE = viewer_schemas.opengeodeweb_viewer.mesh.basemap_layers.$id;
// A base of 4000 m: 3.9 m per pixel with 4 columns of tiles
const HALF_BASE = 2000;
const BASE_BOUNDS = { x_min: -HALF_BASE, y_min: -HALF_BASE, x_max: HALF_BASE, y_max: HALF_BASE };
const BASE_ZOOM = 14;
// The camera looks straight down from this height
const CAMERA_HEIGHT = 100;
const PAN_OFFSET = 5;
const DETAIL_MARGIN = 50;
const DETAIL_COLUMNS = 5;
const DETAIL_ZOOM = 18;

interface Bounds {
  x_min: number;
  y_min: number;
  x_max: number;
  y_max: number;
}
interface Counters {
  base: number;
  detail: number;
}
interface ViewerRequest {
  schema: { $id: string };
  params: { id: string; detail_of?: string; layers?: { opacity: number }[] };
}
interface BuildRequest {
  schema: { $id: string };
  params: { margin?: boolean; bounds: Bounds; maps: string[] };
}

async function flush(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0);
}

// Changes the camera: it is not at rest until the delay has passed
function moveCamera(): void {
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  hybridViewerStore.is_moving = true;
}

function zoomCamera(factor: number): void {
  const camera = useHybridViewerStore("viewer_1").camera_options;
  Object.assign(camera, {
    position: [0, 0, CAMERA_HEIGHT * factor],
    distance: CAMERA_HEIGHT * factor,
  });
}

function panCameraSlightly(): void {
  const camera = useHybridViewerStore("viewer_1").camera_options;
  Object.assign(camera, {
    position: [PAN_OFFSET, PAN_OFFSET, CAMERA_HEIGHT],
    focal_point: [PAN_OFFSET, PAN_OFFSET, 0],
  });
}

function isDetailApply(request: ViewerRequest): boolean {
  return request.schema.$id === APPLY_ROUTE && request.params.detail_of !== undefined;
}

// The viewer refuses the detail only
async function refuseDetail(request: ViewerRequest): Promise<unknown> {
  await Promise.resolve();
  if (isDetailApply(request)) {
    throw new Error("apply failed");
  }
  return {};
}

function holdDetail(pending: Promise<unknown>): (request: ViewerRequest) => Promise<unknown> {
  return async (request) => {
    if (isDetailApply(request)) {
      await pending;
    }
    return {};
  };
}

function layersOf(requests: ViewerRequest[], id: string): ViewerRequest[] {
  return requests.filter(
    (request) => request.schema.$id === LAYERS_ROUTE && request.params.id === id,
  );
}

// The back builds the requested maps
function builtMaps(request: BuildRequest): { map: string; sources: string[] }[] {
  return request.params.maps.map((map) => ({ map, sources: [] }));
}

function baseResponse(
  counters: Counters,
  baseColumns: number,
  request: BuildRequest,
): Record<string, unknown> {
  counters.base += 1;
  return {
    id: `basemap-${counters.base}`,
    columns: baseColumns,
    rows: baseColumns,
    zoom: BASE_ZOOM,
    bounds: BASE_BOUNDS,
    attribution: "test",
    maps: builtMaps(request),
  };
}

// The back widens the requested area to whole tiles
function detailResponse(
  counters: Counters,
  request: BuildRequest,
  zoom: number,
): Record<string, unknown> {
  const { bounds } = request.params;
  counters.detail += 1;
  return {
    id: `detail-${counters.detail}`,
    columns: DETAIL_COLUMNS,
    rows: DETAIL_COLUMNS,
    zoom,
    bounds: {
      x_min: bounds.x_min - DETAIL_MARGIN,
      y_min: bounds.y_min - DETAIL_MARGIN,
      x_max: bounds.x_max + DETAIL_MARGIN,
      y_max: bounds.y_max + DETAIL_MARGIN,
    },
    attribution: `© Detail tiles ${counters.detail}`,
    maps: builtMaps(request),
  };
}

export {
  type BuildRequest,
  type Counters,
  type ViewerRequest,
  BASE_ZOOM,
  CAMERA_HEIGHT,
  DETAIL_ZOOM,
  HALF_BASE,
  baseResponse,
  detailResponse,
  flush,
  holdDetail,
  layersOf,
  moveCamera,
  panCameraSlightly,
  refuseDetail,
  zoomCamera,
};
