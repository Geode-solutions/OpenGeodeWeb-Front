import { type BasemapBuildNumber, type BuildNumbers, useBuildNumbers } from "./build_numbers.js";
import { type BasemapLayers, type SentLayers, warnNoGeology } from "./layers.js";
import { type MapStyle, sortedMaps } from "@ogw_front/utils/basemap_tree";
import { type RequestBuild, useBuildRequest } from "./build_request.js";
import { type ShownBasemap, useShownBasemap } from "./shown_basemap.js";
import type { BasemapBuildResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { Extent } from "./extent.js";
import type { Ref } from "vue";
import { ignoreError } from "./viewer.js";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useCrsStore } from "@ogw_front/stores/crs";

interface BasemapBuilds extends Pick<ShownBasemap, "attribution" | "basemapId" | "grid"> {
  // The maps the sources have nothing of at this place
  absent: Ref<MapStyle[]>;
  downloading: Ref<boolean>;
  rebuild: () => Promise<void>;
  reset: () => void;
}

// What a build works on
interface BuildContext {
  layers: BasemapLayers;
  absent: Ref<MapStyle[]>;
  shown: ShownBasemap;
  numbers: BuildNumbers;
  requestBuild: RequestBuild;
}

const BASEMAP_NAME = "basemap";

// Undefined when a newer build started meanwhile
async function applyBuild(
  { layers, shown, numbers }: BuildContext,
  build: BasemapBuildNumber,
  response: BasemapBuildResponse,
  builtMaps: MapStyle[],
): Promise<SentLayers | undefined> {
  const { built, applyBasemap } = layers;
  // The layers are computed from the maps just built
  built.value = builtMaps;
  // Only while this build still owns the built maps: a newer build may have set its own
  function giveBackMaps(): void {
    if (built.value === builtMaps) {
      built.value = shown.shownMaps();
    }
  }
  let sentLayers: SentLayers = "";
  try {
    sentLayers = await applyBasemap(response, BASEMAP_NAME);
  } catch (error) {
    giveBackMaps();
    // The new mesh must not stay registered without anyone tracking it
    await numbers.discard(build, response.id, true);
    throw error;
  }
  if (numbers.isLatest(build)) {
    return sentLayers;
  }
  giveBackMaps();
  // Superseded while applying: the new basemap must not stay displayed
  await numbers.discard(build, response.id, true);
  return undefined;
}

async function showBuild(
  context: BuildContext,
  build: BasemapBuildNumber,
  response: BasemapBuildResponse,
  extent: Extent,
): Promise<void> {
  const { layers, shown, numbers } = context;
  const previousId = shown.basemapId.value;
  const builtMaps = sortedMaps(response.maps.map(({ map }) => map));
  const sentLayers = await applyBuild(context, build, response, builtMaps);
  if (sentLayers === undefined) {
    return;
  }
  shown.set(response, builtMaps, extent.z);
  if (previousId !== undefined) {
    await numbers.discard(build, previousId, true);
  }
  // The states changed while the basemap was built: the viewer still has the old ones
  if (JSON.stringify(layers.layersParams()) !== sentLayers) {
    await layers.applyLayers(response.id);
  }
  // Always render: the first build has no previous basemap whose removal would render
  await renderEveryViewer();
}

// A map that could not be downloaded may be there
function absentMaps(
  asked: readonly MapStyle[],
  response: BasemapBuildResponse | undefined,
): MapStyle[] {
  const answered = response?.maps.map(({ map }) => map) ?? [];
  const failed = response?.failed_maps ?? [];
  return asked.filter((mapStyle) => ![...answered, ...failed].includes(mapStyle));
}

async function display(
  context: BuildContext,
  build: BasemapBuildNumber,
  extent: Extent,
  crs: CRS,
): Promise<void> {
  const { layers, absent, shown, numbers, requestBuild } = context;
  const asked = layers.maps.value;
  const response = await requestBuild({ maps: asked, crs, extent });
  if (!numbers.isLatest(build)) {
    // A newer build started: this result is obsolete
    if (response !== undefined) {
      await numbers.discard(build, response.id, false);
    }
    return;
  }
  absent.value = absentMaps(asked, response);
  if (response === undefined) {
    // The map stays chosen: it comes at a place that has one. Until then the previous one is not it
    warnNoGeology();
    await shown.clear();
    return;
  }
  await showBuild(context, build, response, extent);
}

// The basemap downloaded for the visible maps around the data, one build replacing the other
function useBasemapBuilds(
  layers: BasemapLayers,
  dataBounds: () => Extent | undefined,
): BasemapBuilds {
  const crsStore = useCrsStore();
  const shown = useShownBasemap(layers);
  const numbers = useBuildNumbers();
  const absent = ref<MapStyle[]>([]);
  const downloading = ref(false);
  const context = { layers, absent, shown, numbers, requestBuild: useBuildRequest() };
  const { basemapId, grid, attribution, forget, clear } = shown;

  async function rebuild(): Promise<void> {
    const build = numbers.start();
    const extent = dataBounds();
    const crs = crsStore.projectCrs;
    if (layers.maps.value.length === 0 || crs === undefined || extent === undefined) {
      downloading.value = false;
      await clear();
      return;
    }
    downloading.value = true;
    try {
      await display(context, build, extent, crs);
    } catch {
      // The request feedback already shows the error: data changes must not repeat it forever
      if (numbers.isLatest(build)) {
        layers.hidden.value = true;
        await clear().catch(ignoreError);
      }
    } finally {
      // Else a newer build goes on
      if (numbers.isLatest(build)) {
        downloading.value = false;
      }
    }
  }

  // A new project: the viewer and the back were cleared, so nothing is requested
  function reset(): void {
    numbers.leaveProject();
    absent.value = [];
    downloading.value = false;
    forget();
  }

  return { absent, downloading, basemapId, grid, attribution, rebuild, reset };
}

export type { BasemapGrid } from "./shown_basemap.js";
export type { BasemapBuilds };
export { useBasemapBuilds };
