import type { BasemapBuildResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { BasemapId } from "@ogw_front/types/identifiers";
import type { BasemapLayers } from "./layers.js";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import type { Ref } from "vue";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useBasemapViewer } from "./viewer.js";

// The grid of the basemap shown, and the height it lies at
interface BasemapGrid extends Pick<BasemapBuildResponse, "bounds" | "columns" | "zoom"> {
  z: Coordinate;
}

interface ShownBasemap {
  basemapId: Ref<BasemapId | undefined>;
  // The detail store compares its resolution with the screen
  grid: Ref<BasemapGrid | undefined>;
  attribution: Ref<string | undefined>;
  // The maps of the basemap shown: a build that fails or is superseded gives them back
  shownMaps: () => MapStyle[];
  set: (response: BasemapBuildResponse, maps: MapStyle[], z: Coordinate) => void;
  forget: () => void;
  clear: () => Promise<void>;
}

// The basemap the viewer shows
function useShownBasemap({ built }: Pick<BasemapLayers, "built">): ShownBasemap {
  const { discardMap } = useBasemapViewer();
  const basemapId = ref<BasemapId | undefined>(undefined);
  const grid = ref<BasemapGrid | undefined>(undefined);
  const attribution = ref<string | undefined>(undefined);
  let shownMaps: MapStyle[] = [];

  function set(response: BasemapBuildResponse, maps: MapStyle[], z: Coordinate): void {
    const { id, bounds, zoom, columns } = response;
    basemapId.value = id;
    shownMaps = maps;
    grid.value = { bounds, zoom, columns, z };
    attribution.value = response.attribution;
  }

  function forget(): void {
    basemapId.value = undefined;
    grid.value = undefined;
    built.value = [];
    shownMaps = [];
    attribution.value = undefined;
  }

  async function clear(): Promise<void> {
    const id = basemapId.value;
    forget();
    if (id === undefined) {
      return;
    }
    await discardMap(id, true);
    await renderEveryViewer();
  }

  return { basemapId, grid, attribution, shownMaps: () => shownMaps, set, forget, clear };
}

export type { BasemapGrid, ShownBasemap };
export { useShownBasemap };
