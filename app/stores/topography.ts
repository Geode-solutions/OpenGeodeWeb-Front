import type { Migrations, SnapshotVersion } from "@ogw_front/utils/project_file/types";
import type {
  TopographyProvider,
  TopographyResolution,
  TopographySnapshot,
} from "./topography_helpers/types.js";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { useAddTopography } from "./topography_helpers/add_to_project.js";
import { useDebounceFn } from "@vueuse/core";
import { useTopographyDownload } from "./topography_helpers/download.js";
import { useTopographyLayers } from "./topography_helpers/layer.js";
import { useTopographySettings } from "./topography_helpers/settings.js";

const UPDATE_DELAY_MILLISECONDS = 500;

// The ground heights of the project area, a layer like the maps: never a data of the project, until the user adds it
export const useTopographyStore = defineStore("topography", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first one: no older state exists
  const migrations: Migrations = {};
  const settings = useTopographySettings();
  const { enabled, available, eye, maxSide, opacity } = settings;
  const topographyDownload = useTopographyDownload();
  const layers = useTopographyLayers(settings, topographyDownload);
  const { layer, visible, loading, isReady } = layers;
  const shown = computed(() => available.value && eye.value);
  // What the viewers show now: the former surface until the new one is there, unless it was hidden
  const shownSurface = computed(() => {
    if (shown.value && visible.value) {
      return layer.value?.surface;
    }
    return undefined;
  });
  const { adding, addToProject } = useAddTopography(layers, shownSurface, eye);

  async function setShown(value: boolean): Promise<void> {
    if (available.value) {
      eye.value = value;
      await layers.update();
    }
  }

  async function setMaxSide(value: TopographyResolution): Promise<void> {
    maxSide.value = value;
    if (shown.value) {
      await layers.update();
    }
  }

  // The layer only: an added surface starts with the usual style
  async function setOpacity(value: Opacity): Promise<void> {
    opacity.value = value;
    await layers.syncOpacity();
  }

  async function listProviders(): Promise<readonly TopographyProvider[]> {
    const asked = settings.wanted();
    if (asked === undefined) {
      return [];
    }
    const providers = await topographyDownload.listProviders(asked);
    return providers;
  }

  // Downloaded again with the georeferenced data, as the maps: only when the area really changed
  const scheduleUpdate = useDebounceFn(() => {
    if (enabled.value) {
      void layers.update();
    }
  }, UPDATE_DELAY_MILLISECONDS);
  watch(settings.dataKey, () => {
    if (eye.value || layer.value !== undefined) {
      void scheduleUpdate();
    }
  });

  // Called once the project data is imported, which does not wait for the download. When the data is not displayed
  // Yet, the layer is updated once it is
  function importStores(snapshot: TopographySnapshot | undefined): void {
    settings.importSettings(snapshot);
    if (shown.value) {
      void layers.update();
    }
  }

  // A new project: the viewer and the back were cleared, so nothing is requested
  function reset(): void {
    layers.leaveProject();
    settings.importSettings(undefined);
  }

  return {
    available,
    shown,
    shownSurface,
    // The viewer has it, even hidden: the maps are draped on it
    layerId: computed(() => layer.value?.surface.id),
    maxSide: readonly(maxSide),
    opacity: readonly(opacity),
    loading,
    adding,
    isReady,
    setShown,
    setMaxSide,
    setOpacity,
    addToProject,
    listProviders,
    exportStores: settings.exportSettings,
    // Before the data, whose area depends on them
    importAddedIds: settings.importAddedIds,
    importStores,
    reset,
    snapshotVersion,
    migrations,
  };
});

export { TOPOGRAPHY_RESOLUTIONS } from "./topography_helpers/types.js";
export type {
  TopographyProvider,
  TopographyResolution,
  TopographySnapshot,
} from "./topography_helpers/types.js";
