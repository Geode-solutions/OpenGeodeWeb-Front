import type { ComputedRef, Ref, ShallowRef } from "vue";
import { type GroundCovers, useGroundCovers } from "./ground_covers.js";
import { type LiveUpdate, keyOf, useRunningRequests } from "./running_requests.js";
import { type TopographyViewer, renderViewers, useTopographyViewer } from "./viewer.js";
import { groundToAsk, isSameProject, sameGroundToAsk } from "./surface_layer.js";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { MapBounds } from "@ogw_front/utils/visible_map_area";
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
  // A new surface waits for what covers it
  cover: GroundCovers["cover"];
  // The surface the viewer has, hidden or not
  layer: ShallowRef<TopographyLayer | undefined>;
  loading: ComputedRef<boolean>;
  // The surface being added to the project: no longer deleted as a layer
  addingId: Ref<DataId | undefined>;
  // The layer is the one the project needs: shown without any download
  isReady: () => boolean;
  // Brings the layer to what is wanted: shows, hides, downloads or removes it
  update: () => Promise<void>;
  // Brings the layer to a part of the project area, or to the whole of it
  follow: (area: MapBounds | undefined, live: LiveUpdate) => Promise<void>;
  // Nothing is downloaded, drawn or added to the project, except this very part: its download then answers
  canFollow: (area: MapBounds | undefined) => boolean;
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
  const covers = useGroundCovers();
  const viewer = useTopographyViewer(layer, opacity, covers);
  const requests = useRunningRequests();
  const loading = computed(() => eye.value && requests.downloading.value);

  function isReady(): boolean {
    const whole = wanted();
    return (
      whole !== undefined && layer.value?.key === keyOf(sameGroundToAsk(whole, layer.value).asked)
    );
  }

  function canFollow(area: MapBounds | undefined): boolean {
    const whole = wanted();
    if (whole === undefined || addingId.value !== undefined) {
      return false;
    }
    return requests.isIdle() || requests.isRunning(groundToAsk(whole, area).asked);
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
    covers,
    release: requests.release,
    discardLayer,
    topographyDownload,
  });

  async function update(): Promise<void> {
    const wantedBy = numbers.start();
    const whole = wanted();
    if (whole === undefined || !isSameProject(whole, layer.value)) {
      topographyDownload.unanswered.forget();
    }
    if (whole === undefined) {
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
    const ground = sameGroundToAsk(whole, layer.value);
    await requests.ask({ ...ground, live: undefined, wantedBy }, handle);
  }

  async function follow(area: MapBounds | undefined, live: LiveUpdate): Promise<void> {
    const whole = wanted();
    if (whole === undefined) {
      return;
    }
    // A surface being added is the one shown at the click: nothing replaces it meanwhile
    function isUseful(surface: BasemapTopographyResponse): boolean {
      return addingId.value === undefined && live.isUseful(surface);
    }
    const wantedBy = numbers.start();
    const ground = groundToAsk(whole, area);
    await requests.ask({ ...ground, live: { ...live, isUseful }, wantedBy }, handle);
  }

  // The viewer and the back clear the project
  function leaveProject(): void {
    numbers.leaveProject();
    requests.clear();
    topographyDownload.unanswered.forget();
    addingId.value = undefined;
    forget();
  }

  return {
    cover: covers.cover,
    layer,
    visible: viewer.visible,
    loading,
    addingId,
    isReady,
    canFollow,
    update,
    follow,
    forget,
    leaveProject,
    leaveViewer: viewer.leaveViewer,
    syncOpacity: viewer.syncOpacity,
  };
}

export type { TopographyLayers };
export { useTopographyLayers };
