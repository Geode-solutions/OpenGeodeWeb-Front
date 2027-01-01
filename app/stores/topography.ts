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
import { useViewFollower } from "./topography_helpers/view_follower.js";

const UPDATE_DELAY_MILLISECONDS = 500;

// The ground heights of the project area, a layer like the maps: never a data of the project, until the user adds it
export const useTopographyStore = defineStore("topography", () => {
  const snapshotVersion: SnapshotVersion = 1;
  // Version 1 is the first one: no older state exists
  const migrations: Migrations = {};
  const settings = useTopographySettings();
  const { enabled, available, eye, shown, maxSide, opacity } = settings;
  const topographyDownload = useTopographyDownload();
  const layers = useTopographyLayers(settings, topographyDownload);
  const { layer, visible, loading, isReady } = layers;
  // What the viewers show now: the former surface until the new one is there, unless it was hidden
  const shownGround = computed(() => {
    if (shown.value && visible.value) {
      return layer.value;
    }
    return undefined;
  });
  const follower = useViewFollower(layers, shown);

  // The surface asked first, then the one of the view. Its requests are counted again from the start of the update:
  // Once it ends, they may already be the ones of another update
  async function update(followAgain: () => void = follower.resume): Promise<void> {
    const updated = layers.update();
    // At once: a download still running for the view is wanted again before its surface comes
    followAgain();
    await updated;
    follower.follow();
  }

  async function setShown(value: boolean): Promise<void> {
    if (!available.value) {
      return;
    }
    eye.value = value;
    await update(follower.restart);
  }

  const { adding, addToProject } = useAddTopography(
    layers,
    shownGround,
    eye,
    follower.resume,
    async () => {
      await setShown(true);
    },
  );

  async function setMaxSide(value: TopographyResolution): Promise<void> {
    maxSide.value = value;
    if (shown.value) {
      await update();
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
      void update();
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
      void update();
    }
  }

  // A new project: the viewer and the back were cleared, so nothing is requested
  function reset(): void {
    layers.leaveProject();
    settings.importSettings(undefined);
    follower.restart();
  }

  return {
    available,
    shown,
    shownSurface: computed(() => shownGround.value?.surface),
    // The same with the heights known around it
    shownGround,
    // The viewer has it, even hidden: the maps are draped on it
    layerId: computed(() => layer.value?.surface.id),
    maxSide: readonly(maxSide),
    opacity: readonly(opacity),
    loading,
    // Why the ground shown may lack heights that exist
    unanswered: computed(() => {
      const { hint } = topographyDownload.unanswered;
      return shown.value ? hint.value : undefined;
    }),
    adding,
    isReady,
    coverGround: layers.cover,
    setShown,
    setMaxSide,
    setOpacity,
    cameraChanged: follower.cameraChanged,
    sizeChanged: follower.sizeChanged,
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
