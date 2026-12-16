// Third party imports
import { type Mock, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import {
  type BuildRequest,
  CAMERA_HEIGHT,
  DETAIL_ZOOM,
  HALF_BASE,
  type ViewerRequest,
  baseResponse,
  detailResponse,
  flush,
} from "@ogw_tests/unit/helpers/basemap_detail";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const DELETE_ROUTE = back_schemas.opengeodeweb_back.basemap.delete.$id;
const BASE_BOX = [-HALF_BASE, HALF_BASE, -HALF_BASE, HALF_BASE, 0, 0];
const TOP_VIEW_ANGLE = 90;
const SCREEN_WIDTH = 1000;
const SCREEN_HEIGHT = 800;
// Looking straight down from 100 m, 90 degrees of vertical field of view, on a 1000 x 800 screen:
// 0.25 m per pixel, 250 m x 200 m seen
const TOP_VIEW = {
  position: [0, 0, CAMERA_HEIGHT],
  focal_point: [0, 0, 0],
  view_up: [0, 1, 0],
  view_angle: TOP_VIEW_ANGLE,
  distance: CAMERA_HEIGHT,
};
const FIRST_DATA = "a";
const DEFAULT_BASE_COLUMNS = 4;

interface BasemapDetailMocks {
  backRequest: Mock<(request: BuildRequest) => unknown>;
  deleteRequest: Mock<(request: BuildRequest) => Promise<unknown>>;
  viewerRequest: Mock<(request: ViewerRequest) => Promise<unknown>>;
  deregisterObject: Mock<(id: string) => Promise<unknown>>;
  // A detail build waits for it when the setup asks for a slow detail
  slowDetail: PromiseWithResolvers<unknown> | undefined;
}

interface BasemapDetailOptions {
  baseColumns?: number;
  slowDetail?: boolean;
  detailZooms?: number[];
}

// Fresh spies for one test
function createBasemapDetailMocks(): BasemapDetailMocks {
  return {
    backRequest: vi.fn<(request: BuildRequest) => unknown>(),
    deleteRequest: vi.fn<(request: BuildRequest) => Promise<unknown>>().mockResolvedValue({}),
    viewerRequest: vi.fn<(request: ViewerRequest) => Promise<unknown>>().mockResolvedValue({}),
    deregisterObject: vi.fn<(id: string) => Promise<unknown>>().mockResolvedValue({}),
    slowDetail: undefined,
  };
}

// The back answers the base and detail builds, the data and the viewer are mocked
function mockBasemapBack(mocks: BasemapDetailMocks, options: BasemapDetailOptions): void {
  const counters = { base: 0, detail: 0 };
  const { baseColumns = DEFAULT_BASE_COLUMNS } = options;
  const backStore = useBackStore();
  backStore.request = mockAs<typeof backStore.request>(
    async (request: BuildRequest): Promise<unknown> => {
      if (request.schema.$id === DELETE_ROUTE) {
        const deleted: unknown = await mocks.deleteRequest(request);
        return deleted;
      }
      await mocks.backRequest(request);
      if (request.params.margin !== false) {
        return baseResponse(counters, baseColumns, request);
      }
      const response = detailResponse(
        counters,
        request,
        options.detailZooms?.[counters.detail] ?? DETAIL_ZOOM,
      );
      if (mocks.slowDetail !== undefined) {
        await mocks.slowDetail.promise;
      }
      return response;
    },
  );
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(mocks.viewerRequest);
  const dataStore = useDataStore();
  setDataItems([{ data_id: FIRST_DATA, created_at: "1", crs: LAMBERT }]);
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(
    vi.fn<() => Promise<unknown>>().mockResolvedValue({}),
  );
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(mocks.deregisterObject);
}

// The data seen from the top, on a 1000 x 800 screen
function mockTopView(): void {
  // Viewer 1 is shown, without asking the viewer
  useViewersStore().$patch({
    viewers: [{ id: "viewer_1", name: "Viewer 1", view_id: "view_1" }],
  });
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  );
  Object.assign(hybridViewerStore.hybridDb, {
    [FIRST_DATA]: entryWithBounds(BASE_BOX),
  });
  Object.assign(hybridViewerStore.camera_options, TOP_VIEW);
  hybridViewerStore.is_moving = false;
  hybridViewerStore.zScale = 1;
  // Same shape as the store: a holder with the render window in its value
  hybridViewerStore.genericRenderWindow = mockAs<typeof hybridViewerStore.genericRenderWindow>({
    value: {
      getApiSpecificRenderWindow: () => ({
        getSize: (): [number, number] => [SCREEN_WIDTH, SCREEN_HEIGHT],
      }),
    },
  });
}

// A satellite base is built and shown before the test starts
async function setupBasemapDetail(
  mocks: BasemapDetailMocks,
  options: BasemapDetailOptions = {},
): Promise<{
  basemap: ReturnType<typeof useBasemapStore>;
  detail: ReturnType<typeof useBasemapDetailStore>;
}> {
  setupActivePinia();
  setBasemapOption(true);
  mocks.slowDetail = undefined;
  if (options.slowDetail === true) {
    mocks.slowDetail = Promise.withResolvers();
  }
  mockBasemapBack(mocks, options);
  mockTopView();
  const basemap = useBasemapStore();
  const detail = useBasemapDetailStore("viewer_1");
  await basemap.setMaps(["satellite"]);
  await flush();
  mocks.backRequest.mockClear();
  return { basemap, detail };
}

function resolveDetail(mocks: BasemapDetailMocks): void {
  mocks.slowDetail?.resolve({});
}

export { createBasemapDetailMocks, resolveDetail, setupBasemapDetail };
