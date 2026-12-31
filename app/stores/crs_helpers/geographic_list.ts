import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { ChosenArea } from "./chosen_area.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { Ref } from "vue";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";

interface GeographicList {
  geographicList: (geodeObjectType: GeodeObjectType) => Promise<CRS[]>;
  fittingCrsList: (
    geodeObjectType: GeodeObjectType,
    dataIds: DataId[],
  ) => Promise<CRS[] | undefined>;
}

// Session cache of the available CRS
function useGeographicList(chosenArea: Ref<ChosenArea | undefined>): GeographicList {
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

  // Not cached: it depends on the coordinates of the data. The place chosen for the project tells which
  // Of the plausible CRSs are likely. Undefined when the data cannot be checked
  async function fittingCrsList(
    geodeObjectType: GeodeObjectType,
    dataIds: DataId[],
  ): Promise<CRS[] | undefined> {
    const area = chosenArea.value?.area;
    try {
      const response = await backStore.request({
        schema: back_schemas.opengeodeweb_back.crs.fitting_list,
        params: {
          geode_object_type: geodeObjectType,
          ids: dataIds,
          ...(area !== undefined && { area }),
        },
      });
      // No list: none of the data can hold a CRS, like grids
      return response?.crs_list;
    } catch {
      // The back store already reports the error to the user
      return undefined;
    }
  }

  return { geographicList, fittingCrsList };
}

export { useGeographicList };
