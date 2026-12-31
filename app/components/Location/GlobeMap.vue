<script lang="ts">
import {
  GLOBE_PROTOCOL,
  loadGlobeImagery,
  loadGlobeTile,
  retryMissingTile,
} from "@ogw_front/utils/globe_tiles";
import { IMAGERY_ID, globeStyle } from "@ogw_front/utils/globe_style";
import { MapLibreMap, addProtocol, setWorkerUrl } from "maplibre-gl";
import type { GeographicArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import { useTheme } from "vuetify";
import { viewArea } from "@ogw_front/utils/globe_area";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

// Once for every globe. MapLibre looks for its worker next to its own file, where a built app has none
setWorkerUrl(workerUrl);
addProtocol(GLOBE_PROTOCOL, loadGlobeTile);
</script>

<script setup lang="ts">
// Import this component lazily: it brings MapLibre and the land outline

const START_LONGITUDE = 10;
const START_LATITUDE = 30;
const START_ZOOM = 1;
const IMAGERY_URL = "https://cloudless.eox.at";

interface Emits {
  // The area in view, each time the globe moves
  "update:area": [area: GeographicArea];
}
const emit = defineEmits<Emits>();

const theme = useTheme();
const container = useTemplateRef<HTMLElement>("container");
const attribution = ref("");
let map: MapLibreMap | undefined = undefined;

function emitArea(shown: MapLibreMap): void {
  const bounds = shown.getBounds();
  emit(
    "update:area",
    viewArea({
      west: bounds.getWest(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      north: bounds.getNorth(),
    }),
  );
}

// MapLibre only asks a missing tile again once it left the view and came back. A tile that comes back
// Shows that the provider does too: the view is then asked again. Not before: MapLibre drops the tiles
// It already shows when asking them again fails
async function refreshMissingTiles(): Promise<void> {
  if (await retryMissingTile()) {
    map?.refreshTiles(IMAGERY_ID);
  }
}

// Throws when the browser has no WebGL 2, for the parent to capture.
// North stays up, seen from above: the area is what the user sees
function createMap(element: HTMLElement, maxZoom: number | undefined): MapLibreMap {
  const created = new MapLibreMap({
    container: element,
    style: globeStyle(theme.current.value.colors["on-surface"], maxZoom),
    center: [START_LONGITUDE, START_LATITUDE],
    zoom: START_ZOOM,
    minZoom: 0,
    maxZoom,
    maxPitch: 0,
    dragRotate: false,
    touchPitch: false,
    // The credit has its own element
    attributionControl: false,
  });
  created.keyboard.disableRotation();
  created.touchZoomRotate.disableRotation();
  // The view is the one of a globe once the style is loaded
  for (const event of ["style.load", "move"] as const) {
    created.on(event, () => {
      emitArea(created);
    });
  }
  // Without imagery, the style has no tile to ask again
  if (maxZoom !== undefined) {
    created.on("moveend", refreshMissingTiles);
  }
  return created;
}

onMounted(async () => {
  const imagery = await loadGlobeImagery();
  // Closed in the meantime
  if (!container.value) {
    return;
  }
  attribution.value = imagery?.attribution ?? "";
  map = createMap(container.value, imagery?.maxZoom);
});

onBeforeUnmount(() => {
  map?.remove();
  map = undefined;
});
</script>

<template>
  <div class="globe-map">
    <div ref="container" data-testid="globeMap" class="globe-map-canvas" />
    <a
      v-if="attribution"
      data-testid="globeAttribution"
      class="globe-attribution text-medium-emphasis px-1"
      :href="IMAGERY_URL"
      target="_blank"
      rel="noopener"
    >
      {{ attribution }}
    </a>
  </div>
</template>

<style src="maplibre-gl/dist/maplibre-gl.css"></style>

<style scoped>
.globe-map {
  position: relative;
  height: 100%;
}
.globe-map-canvas {
  height: 100%;
}
/* Like the credit of the basemap (BasemapAttribution.vue): small, but legible over the imagery */
.globe-attribution {
  font-size: 10px;
  line-height: 1.4;
  position: absolute;
  left: 8px;
  bottom: 4px;
  max-width: calc(100% - 16px);
  color: inherit;
  background: rgba(var(--v-theme-surface), 0.6);
  border-radius: 4px;
}
</style>
