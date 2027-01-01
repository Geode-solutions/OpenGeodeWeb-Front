// Third party imports
import { disposePinia, getActivePinia } from "pinia";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vi } from "vitest";

// Local imports
import {
  DATA_ID,
  type TopographyMocks,
  VIEWER,
  mockViewers,
} from "@ogw_tests/unit/helpers/topography_mocks";
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { LAMBERT } from "@ogw_tests/unit/helpers/crs";
import { importItem } from "@ogw_front/utils/import_item";
import { setBasemapOption } from "@ogw_tests/unit/helpers/basemap_option";
import { useBackStore } from "@ogw_front/stores/back";
import { useTopographyStore } from "@ogw_front/stores/topography";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const { topography, topography_add, topography_providers, ...others } =
  back_schemas.opengeodeweb_back.basemap;
const WAIT = { timeout: 5000 };

function dataInCrs(crs: NewDataItem["crs"]): NewDataItem {
  return mockAs<NewDataItem>({
    data_id: DATA_ID,
    geode_id: "geode-points",
    name: "points",
    geode_object_type: "PointSet3D",
    viewer_object_type: "mesh",
    is_viewable: true,
    crs,
  });
}

interface TopographySetup {
  option?: boolean;
  // The CRS of the only data of the project, in the project CRS when it has one
  crs?: NewDataItem["crs"];
}

// An opened project with one data, the real stores and their database: only the servers are mocked
async function setupTopography(
  mocks: TopographyMocks,
  { option = true, ...rest }: TopographySetup = {},
): Promise<ReturnType<typeof setupActivePinia>> {
  // The stores of the test or project before would still follow the data, and answer for the new ones
  const previous = getActivePinia();
  if (previous !== undefined) {
    disposePinia(previous);
  }
  const pinia = setupActivePinia();
  setBasemapOption(option);
  const backStore = useBackStore();
  backStore.request = mockAs<typeof backStore.request>(
    async ({ schema, params }: { schema: { $id: string }; params: Record<string, unknown> }) => {
      if (schema.$id === topography_providers.$id) {
        const providers = await mocks.providersRequest(params);
        return providers;
      }
      if (schema.$id === topography.$id) {
        const surface = await mocks.topographyRequest(params);
        return surface;
      }
      if (schema.$id === topography_add.$id) {
        const added = await mocks.addRequest(params);
        return added;
      }
      if (schema.$id === others.delete.$id) {
        const deleted = await mocks.deleteRequest(params);
        return deleted;
      }
      if (schema.$id === others.build.$id) {
        const built = await mocks.buildRequest(params);
        return built;
      }
      return {};
    },
  );
  mockViewers(mocks);
  const dataStore = useDataStore();
  await dataStore.clear();
  useTreeviewStore(VIEWER).clear();
  const crs = "crs" in rest ? rest.crs : LAMBERT;
  await importItem(dataInCrs(crs));
  await vi.waitFor(() => {
    if (!dataStore.items.some((item) => item.data_id === DATA_ID)) {
      throw new Error("The data is not listed yet");
    }
  }, WAIT);
  return pinia;
}

async function showTopography(): Promise<ReturnType<typeof useTopographyStore>> {
  const topographyStore = useTopographyStore();
  await topographyStore.setShown(true);
  return topographyStore;
}

// A download the test answers itself
function pendingDownload(mocks: TopographyMocks): PromiseWithResolvers<Record<string, unknown>> {
  const download = Promise.withResolvers<Record<string, unknown>>();
  mocks.topographyRequest.mockReset();
  mocks.topographyRequest.mockReturnValueOnce(download.promise);
  return download;
}

export { WAIT, pendingDownload, setupTopography, showTopography };
