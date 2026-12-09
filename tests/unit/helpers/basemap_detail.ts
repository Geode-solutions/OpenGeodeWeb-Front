// oxlint-disable no-magic-numbers
// Third party imports
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const REST_DELAY = 250;
const APPLY_ROUTE = viewer_schemas.opengeodeweb_viewer.mesh.apply_basemap.$id;
const LAYERS_ROUTE = viewer_schemas.opengeodeweb_viewer.mesh.basemap_layers.$id;
const DELETE_ROUTE = back_schemas.opengeodeweb_back.basemap.delete.$id;
// A base of 4000 m: 3.9 m per pixel with 4 columns of tiles
const BASE_BOX = [-2000, 2000, -2000, 2000, 0, 0];
const BASE_BOUNDS = { x_min: -2000, y_min: -2000, x_max: 2000, y_max: 2000 };
// Looking straight down from 100 m, 90 degrees of vertical field of view, on a 1000 x 800 screen:
// 0.25 m per pixel, 250 m x 200 m seen
const TOP_VIEW = {
  position: [0, 0, 100],
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  view_angle: 90,
  distance: 100,
};
const FIRST_DATA = "a";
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
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.is_moving = true;
}

function zoomCamera(factor: number): void {
  const camera = useHybridViewerStore().camera_options;
  Object.assign(camera, {
    position: [0, 0, 100 * factor],
    distance: 100 * factor,
  });
}

function panCameraSlightly(): void {
  const camera = useHybridViewerStore().camera_options;
  Object.assign(camera, { position: [5, 5, 100], focal_point: [5, 5, 0] });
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
    zoom: 14,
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
    attribution: "test",
    maps: builtMaps(request),
  };
}

export type { BuildRequest, ViewerRequest };
export {
  BASE_BOX,
  DELETE_ROUTE,
  DETAIL_ZOOM,
  FIRST_DATA,
  LAMBERT,
  REST_DELAY,
  TOP_VIEW,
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
