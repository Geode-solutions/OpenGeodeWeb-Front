import type { ComputedRef, Ref, ShallowRef } from "vue";
import { type TopographyViewer, renderViewers, useTopographyViewer } from "./viewer.js";
import { keyOf, useRunningRequests } from "./running_requests.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { TopographyDownload } from "./download.js";
import type { TopographyLayer } from "./types.js";
import type { TopographySettings } from "./settings.js";
import { useBasemapViewer } from "@ogw_front/stores/basemap_helpers/viewer";
import { useBuildNumbers } from "@ogw_front/stores/basemap_helpers/build_numbers";
import { useLayerRequest } from "./layer_request.js";

interface TopographyLayers extends Pick<
  TopographyViewer,
  "leaveViewer" | "syncOpacity" | "visible"
> {
  // The surface the viewer has, hidden or not
  layer: ShallowRef<TopographyLayer | undefined>;
  loading: ComputedRef<boolean>;
  // The surface being added to the project: no longer deleted as a layer
  addingId: Ref<DataId | undefined>;
  // The layer is the one the project needs: shown without any download
  isReady: () => boolean;
  // Brings the layer to what is wanted: shows, hides, downloads or removes it
  update: () => Promise<void>;
  // Nothing tracks the layer any more, and no running download replaces it
  forget: () => void;
  leaveProject: () => void;
}

// The surface of the heights, one replacing the other. The same one is never asked twice
function useTopographyLayers(
  { eye, opacity, wanted }: Pick<TopographySettings, "eye" | "opacity" | "wanted">,
  topographyDownload: TopographyDownload,
): TopographyLayers {
  const numbers = useBuildNumbers();
  const { discardMap } = useBasemapViewer();
  const layer = shallowRef<TopographyLayer | undefined>(undefined);
  const addingId = ref<DataId | undefined>(undefined);
  const viewer = useTopographyViewer(layer, opacity);
  const requests = useRunningRequests();
  const loading = computed(() => eye.value && requests.downloading.value);

  function isReady(): boolean {
    const asked = wanted();
    return asked !== undefined && layer.value?.key === keyOf(asked);
  }

  async function discardLayer(id: DataId | undefined): Promise<void> {
    if (id !== undefined && id !== addingId.value) {
      await discardMap(id, true);
    }
  }

  function forget(): void {
    numbers.start();
    requests.leaveCurrent();
    layer.value = undefined;
  }

  const handle = useLayerRequest({
    layer,
    eye,
    numbers,
    viewer,
    release: requests.release,
    discardLayer,
    topographyDownload,
  });

  async function update(): Promise<void> {
    const wantedBy = numbers.start();
    const asked = wanted();
    if (asked === undefined) {
      // No georeferenced data any more
      const id = layer.value?.surface.id;
      forget();
      if (id !== undefined) {
        await discardLayer(id);
        await renderViewers();
      }
      return;
    }
    if (!eye.value || isReady()) {
      await viewer.setVisible(eye.value);
      return;
    }
    // The former surface stays as it is meanwhile: shown, or hidden if the eye was off
    await requests.ask(asked, wantedBy, handle);
  }

  // The viewer and the back clear the project
  function leaveProject(): void {
    numbers.leaveProject();
    requests.clear();
    addingId.value = undefined;
    forget();
  }

  return {
    layer,
    visible: viewer.visible,
    loading,
    addingId,
    isReady,
    update,
    forget,
    leaveProject,
    leaveViewer: viewer.leaveViewer,
    syncOpacity: viewer.syncOpacity,
  };
}

export type { TopographyLayers };
export { useTopographyLayers };
