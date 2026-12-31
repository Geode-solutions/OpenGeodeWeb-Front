import back_schemas, {
  type BasemapBuildResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { Extent } from "./extent.js";
import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toErrorResponse } from "@ogw_shared/utils/error_response";
import { useBackStore } from "@ogw_front/stores/back";

interface MapsToBuild {
  maps: MapStyle[];
  crs: CRS;
  extent: Extent;
}

const NOT_FOUND = 404;

const schema = back_schemas.opengeodeweb_back.basemap.build;

function isGeologyAlone(maps: readonly MapStyle[]): boolean {
  return maps.length === 1 && maps.includes("geology");
}

// Undefined at a place without geological map, when it is the only map asked: this is not an error
type RequestBuild = (toBuild: Readonly<MapsToBuild>) => Promise<BasemapBuildResponse | undefined>;

function useBuildRequest(): RequestBuild {
  const backStore = useBackStore();

  async function requestBuild({
    maps,
    crs,
    extent,
  }: Readonly<MapsToBuild>): Promise<BasemapBuildResponse | undefined> {
    const params = { maps: [...maps], crs, ...extent };
    if (!isGeologyAlone(maps)) {
      const response = await backStore.request({ schema, params });
      return response;
    }
    try {
      return await backStore.request({ schema, params }, { skip_feedback_error: true });
    } catch (error) {
      if (toErrorResponse(error).code === NOT_FOUND) {
        return undefined;
      }
      reportError(schema.$id, error);
      throw error;
    }
  }

  return requestBuild;
}

export type { RequestBuild };
export { useBuildRequest };
