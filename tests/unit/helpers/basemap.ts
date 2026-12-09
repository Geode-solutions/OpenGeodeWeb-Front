// oxlint-disable vitest/require-mock-type-parameters, no-magic-numbers
// Third party imports
import { type Mock, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { type DataItem, useDataStore } from "@ogw_front/stores/data";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { setDataItems } from "@ogw_tests/unit/stores/data_helpers";
import { useBackStore } from "@ogw_front/stores/back";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

const LAMBERT = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
const BOX_A = [0, 10, 0, 20, -5, 5];
const BOX_B = [5, 30, -10, 10, 0, 1];
// Data ids in hybridDb: a and c are georeferenced, b is still in local coordinates
const FIRST_DATA = "a";
const SECOND_DATA = "c";
const DELETE_ROUTE = back_schemas.opengeodeweb_back.basemap.delete.$id;

// The mocks of a basemap test, replaced by each setupBasemap
interface BasemapMocks {
  backRequest: Mock;
  deleteRequest: Mock;
  remoteRender: Mock;
  viewerRequest: Mock;
  registerObject: Mock;
  deregisterObject: Mock;
}

function fakeActor(bounds: number[]): unknown {
  return { polydata: { getBounds: () => bounds } };
}

function buildResponse(id: string): Record<string, unknown> {
  return {
    id,
    name: "basemap",
    columns: 2,
    rows: 3,
    attribution: "© Test tiles",
    maps: [{ map: "satellite", sources: ["eox_s2cloudless_2016", "ign_orthophotos"] }],
  };
}

function georeferenced(): DataItem[] {
  return mockAs<DataItem[]>([
    { data_id: "a", created_at: "1", crs: LAMBERT },
    { data_id: "b", created_at: "2" },
    { data_id: "c", created_at: "3", crs: LAMBERT },
  ]);
}

function setupBasemap(
  mocks: BasemapMocks,
  basemapOption = true,
): ReturnType<typeof useBasemapStore> {
  setupActivePinia();
  setBasemapOption(basemapOption);
  mocks.backRequest = vi.fn().mockResolvedValue(buildResponse("basemap-1"));
  mocks.deleteRequest = vi.fn().mockResolvedValue({});
  mocks.remoteRender = vi.fn().mockResolvedValue(undefined);
  mocks.viewerRequest = vi.fn().mockResolvedValue({});
  mocks.registerObject = vi.fn().mockResolvedValue({});
  mocks.deregisterObject = vi.fn().mockResolvedValue({});

  const backStore = useBackStore();
  // Builds and deletions are spied apart: build counts stay readable.
  // This test's own spies: a debounced rebuild left by a previous test must not reach them.
  const buildSpy = mocks.backRequest;
  const deleteSpy = mocks.deleteRequest;
  backStore.request = mockAs<typeof backStore.request>(
    async (request: { schema: { $id: string } }): Promise<unknown> => {
      const spy = request.schema.$id === DELETE_ROUTE ? deleteSpy : buildSpy;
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
  const hybridViewerStore = useHybridViewerStore();
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(
    mocks.remoteRender,
  );
  Object.assign(hybridViewerStore.hybridDb, {
    [FIRST_DATA]: fakeActor(BOX_A),
    [SECOND_DATA]: fakeActor(BOX_B),
  });
  return useBasemapStore();
}

export {
  BOX_A,
  type BasemapMocks,
  FIRST_DATA,
  LAMBERT,
  buildResponse,
  fakeActor,
  georeferenced,
  setupBasemap,
};
