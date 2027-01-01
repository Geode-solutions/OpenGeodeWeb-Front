import type {
  BasemapTopographyProvidersResponse,
  BasemapTopographyResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { GroundHeights, MapBounds } from "@ogw_front/utils/visible_map_area";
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

type TopographyKey = string;

// The whole area of the project: it changes with the data
interface ProjectGround {
  key: TopographyKey;
  // With the margin the back adds around the data: the area asked, whatever part of it got heights
  bounds: MapBounds;
  // All the heights found there until now. Unknown when the back gives no light file of the surfaces
  heights: GroundHeights | undefined;
}

// The heights of all the ground of an area
interface Relief {
  area: MapBounds;
  heights: GroundHeights;
}

// A surface of the viewer, with what it was asked for
interface TopographyLayer {
  key: TopographyKey;
  surface: BasemapTopographyResponse;
  project: ProjectGround;
  // The part of the project area it covers, none when it is the whole of it
  area: MapBounds | undefined;
  // From the largest area to the one of the surface, each inside the one before
  reliefs: readonly Relief[];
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
  ProjectGround,
  Relief,
  TopographyKey,
  TopographyLayer,
  TopographyProvider,
  TopographyRequest,
  TopographyResolution,
  TopographySnapshot,
};
