<script setup lang="ts">
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBasemapDetailStore } from "@ogw_front/stores/basemap_detail";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

// The back joins the credits of the sources of a map with it
const SEPARATOR = " | ";

// Props of the credit of the online data of a viewer
interface BasemapAttributionProps {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<BasemapAttributionProps>();

const basemapStore = useBasemapStore();
const basemapDetailStore = useBasemapDetailStore(viewerId);
const topographyStore = useTopographyStore();

// The sources of the base, then the ones only the detail over it has
const attribution = computed(() => {
  // A hidden basemap stays built: its attribution goes with its maps
  if (basemapStore.maps.length === 0) {
    return "";
  }
  const sources = [basemapStore.attribution, basemapDetailStore.attribution].flatMap(
    (credit) => credit?.split(SEPARATOR) ?? [],
  );
  return [...new Set(sources)].join(SEPARATOR);
});

// The credit of the topography follows
const mapsCredit = computed(() => {
  if (attribution.value !== "" && topographyStore.shownSurface) {
    return `${attribution.value} |`;
  }
  return attribution.value;
});
</script>

<template>
  <span
    v-if="attribution || topographyStore.shownSurface"
    data-testid="basemapAttribution"
    class="basemap-attribution text-medium-emphasis px-1"
  >
    {{ mapsCredit }}
    <span
      v-if="topographyStore.shownSurface"
      data-testid="topographyAttribution"
      class="topography-attribution"
    >
      {{ topographyStore.shownSurface.attribution }}
      <InfoTooltip
        :text="
          $t('onlineData.heightReference', {
            reference: topographyStore.shownSurface.height_reference,
          })
        "
        location="top"
      />
    </span>
  </span>
</template>

<style scoped>
/* The licences of the basemaps (ODbL, CC BY, Etalab) ask for a visible and legible credit, with no size: 10px
   Stays legible, like the credits of web maps, on a background that keeps its contrast over the map */
.basemap-attribution {
  font-size: 10px;
  line-height: 1.4;
  position: absolute;
  left: 8px;
  bottom: 4px;
  z-index: 1;
  background: rgba(var(--v-theme-surface), 0.6);
  border-radius: 4px;
  pointer-events: none;
}

/* Its tooltip tells what the heights are measured from */
.topography-attribution {
  pointer-events: auto;
}
</style>
