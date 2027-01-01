import type { ComputedRef, Ref } from "vue";
import {
  DEFAULT_RESOLUTION,
  type TopographyRequest,
  type TopographyResolution,
  type TopographySnapshot,
} from "./types.js";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import { readBasemapOption } from "@ogw_front/utils/basemap_option";
import { useAddedTopographiesStore } from "./added_topographies.js";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useGeoreferenced } from "@ogw_front/stores/basemap_helpers/georeferenced";

interface TopographySettings {
  enabled: ComputedRef<boolean>;
  available: ComputedRef<boolean>;
  // The eye as the user left it, even without any georeferenced data to show the heights of
  eye: Ref<boolean>;
  shown: ComputedRef<boolean>;
  maxSide: Ref<TopographyResolution>;
  opacity: Ref<Opacity>;
  // What the project needs now: none until it has georeferenced data displayed
  wanted: () => TopographyRequest | undefined;
  // Changes with the georeferenced data and their extent
  dataKey: () => string;
  exportSettings: () => TopographySnapshot | undefined;
  importAddedIds: (snapshot: TopographySnapshot | undefined) => void;
  importSettings: (snapshot: TopographySnapshot | undefined) => void;
}

// What the user chose, saved with the project, and what it asks for
function useTopographySettings(): TopographySettings {
  const appConfig = useAppConfig();
  // Offered with the maps, by the same option of the app
  const enabled = computed(() => readBasemapOption(appConfig));
  const georeferenced = useGeoreferenced();
  const available = computed(() => enabled.value && georeferenced.available.value);
  const crsStore = useCrsStore();
  const dataStore = useDataStore();
  const addedTopographies = useAddedTopographiesStore();
  const eye = ref(false);
  const shown = computed(() => available.value && eye.value);
  const maxSide = ref<TopographyResolution>(DEFAULT_RESOLUTION);
  const opacity = ref<Opacity>(1);

  function wanted(): TopographyRequest | undefined {
    const extent = georeferenced.dataBounds();
    const crs = crsStore.projectCrs;
    if (!available.value || crs === undefined || extent === undefined) {
      return undefined;
    }
    const { bounds, margin } = extent;
    return { bounds, crs, max_side: maxSide.value, ...(margin === false && { margin }) };
  }

  // Nothing is saved until the user chooses something: a project of an app without topography is as before
  function exportSettings(): TopographySnapshot | undefined {
    // Without those deleted since
    const added = dataStore.items
      .map((item) => item.data_id)
      .filter((id) => addedTopographies.isAdded(id));
    const isDefault = !eye.value && maxSide.value === DEFAULT_RESOLUTION && opacity.value === 1;
    if (isDefault && added.length === 0) {
      return undefined;
    }
    return {
      shown: eye.value,
      max_side: maxSide.value,
      opacity: opacity.value,
      ...(added.length > 0 && { added_ids: added }),
    };
  }

  function importAddedIds(snapshot: TopographySnapshot | undefined): void {
    addedTopographies.ids = [...(snapshot?.added_ids ?? [])];
  }

  function importSettings(snapshot: TopographySnapshot | undefined): void {
    eye.value = snapshot?.shown ?? false;
    maxSide.value = snapshot?.max_side ?? DEFAULT_RESOLUTION;
    opacity.value = snapshot?.opacity ?? 1;
    importAddedIds(snapshot);
  }

  return {
    enabled,
    available,
    eye,
    shown,
    maxSide,
    opacity,
    wanted,
    dataKey: georeferenced.dataKey,
    exportSettings,
    importAddedIds,
    importSettings,
  };
}

export type { TopographySettings };
export { useTopographySettings };
