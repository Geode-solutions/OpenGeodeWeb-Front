import type {
  BasemapTopographyProvidersResponse,
  BasemapTopographyResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Extent } from "@ogw_front/stores/basemap_helpers/extent";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";

type TopographyProvider = BasemapTopographyProvidersResponse["providers"][number];

// The number of heights on the longest side of the area
const COARSE = 128;
const MEDIUM = 256;
const FINE = 512;
const FINEST = 1024;
const TOPOGRAPHY_RESOLUTIONS = [COARSE, MEDIUM, FINE, FINEST] as const;
type TopographyResolution = (typeof TOPOGRAPHY_RESOLUTIONS)[number];
const DEFAULT_RESOLUTION: TopographyResolution = FINE;

// What the back is asked for, before the providers: the area as the basemap asks it, and the resolution
interface TopographyRequest extends Pick<Extent, "bounds" | "margin"> {
  crs: CRS;
  max_side: TopographyResolution;
}

// Two requests are the same when their keys are
type TopographyKey = string;

// A surface of the viewer, with what it was asked for
interface TopographyLayer {
  key: TopographyKey;
  surface: BasemapTopographyResponse;
}

interface TopographySnapshot {
  shown: boolean;
  max_side: TopographyResolution;
  opacity: Opacity;
  // The topographies added to the project, when there are some
  added_ids?: DataId[];
}

export { DEFAULT_RESOLUTION, TOPOGRAPHY_RESOLUTIONS };
export type {
  TopographyKey,
  TopographyLayer,
  TopographyProvider,
  TopographyRequest,
  TopographyResolution,
  TopographySnapshot,
};
