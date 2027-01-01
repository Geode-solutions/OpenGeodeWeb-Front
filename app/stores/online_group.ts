import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useTopographyStore } from "@ogw_front/stores/topography";

// The online data on at a time
interface OnlineShown {
  maps: readonly MapStyle[];
  topography: boolean;
}

const NOTHING: OnlineShown = { maps: [], topography: false };

function hasAny({ maps, topography }: OnlineShown): boolean {
  return maps.length > 0 || topography;
}

// The eye of the group of the online data, the same for every tree
export const useOnlineGroupStore = defineStore("onlineGroup", () => {
  const basemapStore = useBasemapStore();
  const topographyStore = useTopographyStore();
  // What the eye of the group hid
  const hidden = ref<OnlineShown>(NOTHING);

  async function showMaps(maps: readonly MapStyle[]): Promise<void> {
    if (maps.join(",") === basemapStore.maps.join(",")) {
      return;
    }
    try {
      await basemapStore.setMaps(maps);
    } catch {
      // Already reported by the request feedback
    }
  }

  async function showMapsAgain(maps: readonly MapStyle[]): Promise<void> {
    try {
      await basemapStore.showAgain(maps);
    } catch {
      // Already reported by the request feedback
    }
  }

  // An eye of the group was used on its own, or the project was left
  function forget(): void {
    hidden.value = NOTHING;
  }

  function hide(shown: OnlineShown): void {
    hidden.value = shown;
    void showMaps([]);
    if (shown.topography) {
      void topographyStore.setShown(false);
    }
  }

  // Only what it hid itself, and never with a download
  function readyAgain(): OnlineShown {
    return {
      maps: hidden.value.maps.filter((mapStyle) => basemapStore.ready.includes(mapStyle)),
      topography: hidden.value.topography && topographyStore.isReady(),
    };
  }

  function showAgain(): void {
    const { maps, topography } = readyAgain();
    if (maps.length > 0) {
      void showMapsAgain(maps);
    }
    if (topography) {
      void topographyStore.setShown(true);
    }
  }

  function shownNow(): OnlineShown {
    return { maps: [...basemapStore.maps], topography: topographyStore.shown };
  }

  // Otherwise a click on its eye would change nothing
  const canToggle = computed(() => hasAny(shownNow()) || hasAny(readyAgain()));

  function toggle(): void {
    const shown = shownNow();
    if (hasAny(shown)) {
      hide(shown);
    } else {
      showAgain();
    }
  }

  return { hidden, canToggle, toggle, forget, showMaps };
});
