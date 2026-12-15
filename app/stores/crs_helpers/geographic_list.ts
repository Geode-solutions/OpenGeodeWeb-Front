import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";

// The whole list, and the CRS of it whose area of use contains the data
interface FittingCrsList {
  all: CRS[];
  fitting: CRS[];
}

interface GeographicList {
  geographicList: (geodeObjectType: GeodeObjectType) => Promise<CRS[]>;
  fittingCrsList: (
    geodeObjectType: GeodeObjectType,
    dataIds: DataId[],
  ) => Promise<FittingCrsList | undefined>;
}

// Session cache of the available CRS
function useGeographicList(): GeographicList {
  const backStore = useBackStore();
  // OpenGeode geosciences lists the same geographic CRS for 2D and 3D data: one list for all types
  let geographicListPromise: Promise<CRS[]> | undefined = undefined;

  async function fetchGeographicList(geodeObjectType: GeodeObjectType): Promise<CRS[]> {
    try {
      const response = await backStore.request({
        schema: back_schemas.opengeodeweb_back.crs.geographic_list,
        params: { geode_object_type: geodeObjectType },
      });
      if (response?.crs_list !== undefined) {
        return response.crs_list;
      }
    } catch {
      // The back store already reports the error to the user
    }
    // A failed request is not cached: the next call retries
    geographicListPromise = undefined;
    return [];
  }

  async function geographicList(geodeObjectType: GeodeObjectType): Promise<CRS[]> {
    // The promise is cached, so dialogs opened together share a single request.
    // The back still checks each CRS against the list of the data dimension
    geographicListPromise ??= fetchGeographicList(geodeObjectType);
    const list = await geographicListPromise;
    return list;
  }

  // Not cached: it depends on the coordinates of the data. Undefined when the data cannot be checked
  async function fittingCrsList(
    geodeObjectType: GeodeObjectType,
    dataIds: DataId[],
  ): Promise<FittingCrsList | undefined> {
    try {
      const response = await backStore.request({
        schema: back_schemas.opengeodeweb_back.crs.geographic_list,
        params: { geode_object_type: geodeObjectType, ids: dataIds },
      });
      // Data that cannot hold a CRS, like grids, have no flag
      if (!response?.crs_list.some(({ fits }) => fits !== undefined)) {
        return undefined;
      }
      const entries = response.crs_list.map(({ fits, ...crs }) => ({ fits, crs }));
      return {
        all: entries.map(({ crs }) => crs),
        fitting: entries.filter(({ fits }) => fits === true).map(({ crs }) => crs),
      };
    } catch {
      // The back store already reports the error to the user
      return undefined;
    }
  }

  return { geographicList, fittingCrsList };
}

export type { FittingCrsList };
export { useGeographicList };
