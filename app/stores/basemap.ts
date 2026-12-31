import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import { readBasemapOption } from "@ogw_front/utils/basemap_option";
import { useBasemapBuilds } from "./basemap_helpers/builds.js";
import { useBasemapDrape } from "./basemap_helpers/drape.js";
import { useBasemapLayers } from "./basemap_helpers/layers.js";
import { useBasemapSettings } from "./basemap_helpers/settings.js";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDebounceFn } from "@vueuse/core";
import { useGeoreferenced } from "./basemap_helpers/georeferenced.js";

const REBUILD_DELAY_MILLISECONDS = 500;

export const useBasemapStore = defineStore("basemap", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first versioned one: a legacy state is read as is
  const migrations: Migrations = { 0: (state) => state };
  const appConfig = useAppConfig();
  const enabled = computed(() => readBasemapOption(appConfig));
  const georeferenced = useGeoreferenced();
  const { georeferencedIds, dataBounds, dataKey } = georeferenced;
  const available = computed(() => enabled.value && georeferenced.available.value);
  const layers = useBasemapLayers(georeferencedIds);
  const { shown, hidden, maps, opacities, crop, layersParams, applyLayers, applyBasemap } = layers;
  const builds = useBasemapBuilds(layers, dataBounds);
  const { basemapId, grid, attribution, reset } = builds;
  const { drapeChanges, syncDrape } = useBasemapDrape(layers, basemapId, georeferencedIds);
  async function rebuild(): Promise<void> {
    if (enabled.value) {
      await builds.rebuild();
    }
  }
  const settings = useBasemapSettings(layers, basemapId, rebuild);
  const { setMaps, setOpacity, setCrop, exportStores, importStores } = settings;

  const scheduleRebuild = useDebounceFn(() => {
    void rebuild();
  }, REBUILD_DELAY_MILLISECONDS);
  // Rebuilt when the georeferenced data or their extent change: data added, removed, converted,
  // Aligned, or displayed after a project import
  watch(dataKey, () => {
    // A hidden basemap would be out of date once shown again: the rebuild removes it
    if (maps.value.length > 0 || basemapId.value !== undefined) {
      void scheduleRebuild();
    }
  });
  // A place was chosen: its maps are shown, even hidden by the user or by a failed build. The same place
  // Chosen again changes nothing else, so the build is always asked
  function showMaps(): void {
    if (hidden.value) {
      hidden.value = false;
      void scheduleRebuild();
    }
  }
  // The data in the chosen area do not rebuild its map
  const crsStore = useCrsStore();
  watch([basemapId, (): string => georeferencedIds().join(",")], () => {
    if (crsStore.mapArea !== undefined) {
      void syncDrape();
    }
  });

  return {
    maps,
    shown,
    opacities,
    crop,
    basemapId,
    grid,
    attribution,
    drapeChanges,
    available,
    setMaps,
    showMaps,
    setOpacity,
    setCrop,
    rebuild,
    reset,
    layersParams,
    applyLayers,
    applyBasemap,
    exportStores,
    importStores,
    snapshotVersion,
    migrations,
  };
});

export type { BasemapSnapshot } from "./basemap_helpers/settings.js";
export type { MapStyle } from "@ogw_front/utils/basemap_tree";
