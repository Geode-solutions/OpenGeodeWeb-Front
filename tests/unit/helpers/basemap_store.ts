// Third party imports
import { type Mock, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { entryWithBounds } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";

const BOX_A_MAX_X = 10;
const BOX_A_MAX_Y = 20;
const BOX_A_HALF_Z = 5;
const BOX_B_MIN_X = 5;
const BOX_B_MAX_X = 30;
const BOX_B_HALF_Y = 10;
const BOX_A = [0, BOX_A_MAX_X, 0, BOX_A_MAX_Y, -BOX_A_HALF_Z, BOX_A_HALF_Z];
const BOX_B = [BOX_B_MIN_X, BOX_B_MAX_X, -BOX_B_HALF_Y, BOX_B_HALF_Y, 0, 1];
// Data ids in hybridDb: a and c are georeferenced, b is still in local coordinates
const FIRST_DATA = "a";
const SECOND_DATA = "c";
const DELETE_ROUTE = back_schemas.opengeodeweb_back.basemap.delete.$id;

type RequestFn = (...args: unknown[]) => Promise<unknown>;
type RequestMock = Mock<RequestFn>;

interface BasemapMocks {
  backRequest: RequestMock;
  deleteRequest: RequestMock;
  remoteRender: RequestMock;
  viewerRequest: RequestMock;
  registerObject: RequestMock;
  deregisterObject: RequestMock;
}

function buildResponse(id: string): Record<string, unknown> {
  return {
    id,
    name: "basemap",
    columns: 2,
    rows: 3,
    attribution: "© Test tiles",
    maps: [{ map: "satellite", sources: ["eox_s2cloudless_2016", "ign_orthophotos"] }],
    failed_maps: [],
  };
}

function georeferenced(): DataItem[] {
  return mockAs<DataItem[]>([
    { data_id: "a", created_at: "1", crs: LAMBERT },
    { data_id: "b", created_at: "2" },
    { data_id: "c", created_at: "3", crs: LAMBERT },
  ]);
}

// Fresh spies for one test: a debounced rebuild left by a previous test must not reach them
function createBasemapMocks(): BasemapMocks {
  return {
    backRequest: vi.fn<RequestFn>().mockResolvedValue(buildResponse("basemap-1")),
    deleteRequest: vi.fn<RequestFn>().mockResolvedValue({}),
    remoteRender: vi.fn<RequestFn>().mockResolvedValue(undefined),
    viewerRequest: vi.fn<RequestFn>().mockResolvedValue({}),
    registerObject: vi.fn<RequestFn>().mockResolvedValue({}),
    deregisterObject: vi.fn<RequestFn>().mockResolvedValue({}),
  };
}

// Plugs the spies into the stores, with a and c georeferenced in the data and the viewer
function setupBasemapStore(
  mocks: BasemapMocks,
  basemapOption = true,
): ReturnType<typeof useBasemapStore> {
  setupActivePinia();
  setBasemapOption(basemapOption);
  const backStore = useBackStore();
  // Builds and deletions are spied apart: build counts stay readable
  backStore.request = mockAs<typeof backStore.request>(
    async (request: { schema: { $id: string } }): Promise<unknown> => {
      const spy = request.schema.$id === DELETE_ROUTE ? mocks.deleteRequest : mocks.backRequest;
      const result: unknown = await spy(request);
      return result;
    },
  );
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(mocks.viewerRequest);
  const dataStore = useDataStore();
  setDataItems(georeferenced());
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(mocks.registerObject);
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(mocks.deregisterObject);
  // Viewer 1 is shown, without asking the viewer
  useViewersStore().$patch({
    viewers: [{ id: "viewer_1", name: "Viewer 1", view_id: "view_1" }],
  });
  const hybridViewerStore = useHybridViewerStore("viewer_1");
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    mocks.remoteRender,
  );
  Object.assign(hybridViewerStore.hybridDb, {
    [FIRST_DATA]: entryWithBounds(BOX_A),
    [SECOND_DATA]: entryWithBounds(BOX_B),
  });
  return useBasemapStore();
}

export {
  type BasemapMocks,
  BOX_A,
  FIRST_DATA,
  buildResponse,
  createBasemapMocks,
  georeferenced,
  setupBasemapStore,
};
