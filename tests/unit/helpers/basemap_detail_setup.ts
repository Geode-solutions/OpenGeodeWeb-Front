// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import {
  BASE_BOX,
  type BuildRequest,
  DELETE_ROUTE,
  DETAIL_ZOOM,
  FIRST_DATA,
  LAMBERT,
  TOP_VIEW,
  type ViewerRequest,
  baseResponse,
  detailResponse,
  flush,
} from "@ogw_tests/unit/helpers/basemap_detail";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

// The mocks of a basemap detail test, replaced by each setupWithBase
interface BasemapDetailMocks {
  backRequest: Mock;
  deleteRequest: Mock;
  viewerRequest: Mock<(request: ViewerRequest) => Promise<unknown>>;
  deregisterObject: Mock;
  slowDetail: PromiseWithResolvers<unknown> | undefined;
}

async function setupWithBase(
  mocks: BasemapDetailMocks,
  options: { baseColumns?: number; slowDetail?: boolean; detailZooms?: number[] } = {},
): Promise<{
  basemap: ReturnType<typeof useBasemapStore>;
  detail: ReturnType<typeof useBasemapDetailStore>;
}> {
  setupActivePinia();
  setBasemapOption(true);
  const counters = { base: 0, detail: 0 };
  mocks.slowDetail = undefined;
  if (options.slowDetail === true) {
    mocks.slowDetail = Promise.withResolvers();
  }
  const { baseColumns = 4 } = options;
  const buildSpy = vi.fn();
  mocks.backRequest = buildSpy;
  mocks.deleteRequest = vi.fn().mockResolvedValue({});
  const deleteSpy = mocks.deleteRequest;
  mocks.viewerRequest = vi.fn<(request: ViewerRequest) => Promise<unknown>>().mockResolvedValue({});
  mocks.deregisterObject = vi.fn().mockResolvedValue({});
  const backStore = useBackStore();
  backStore.request = mockAs<typeof backStore.request>(
    async (request: BuildRequest): Promise<unknown> => {
      if (request.schema.$id === DELETE_ROUTE) {
        const deleted: unknown = await deleteSpy(request);
        return deleted;
      }
      await buildSpy(request);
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
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(vi.fn().mockResolvedValue({}));
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(mocks.deregisterObject);
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    vi.fn().mockResolvedValue(undefined),
  );
  Object.assign(hybridViewerStore.hybridDb, {
    [FIRST_DATA]: { polydata: { getBounds: () => BASE_BOX } },
  });
  Object.assign(hybridViewerStore.camera_options, TOP_VIEW);
  hybridViewerStore.is_moving = false;
  hybridViewerStore.zScale = 1;
  // Same shape as the store: a holder with the render window in its value
  hybridViewerStore.genericRenderWindow = mockAs<typeof hybridViewerStore.genericRenderWindow>({
    value: {
      getApiSpecificRenderWindow: () => ({ getSize: (): [number, number] => [1000, 800] }),
    },
  });
  const basemap = useBasemapStore();
  const detail = useBasemapDetailStore();
  await basemap.setMaps(["satellite"]);
  await flush();
  mocks.backRequest.mockClear();
  return { basemap, detail };
}

function resolveDetail(mocks: BasemapDetailMocks): void {
  mocks.slowDetail?.resolve({});
}

export { type BasemapDetailMocks, resolveDetail, setupWithBase };
