import {
  type BasemapBuildNumber,
  useBuildNumbers,
} from "@ogw_front/stores/basemap_helpers/build_numbers";
import type { ComputedRef, Ref, ShallowRef } from "vue";
import type { TopographyKey, TopographyLayer, TopographyRequest } from "./types.js";
import { type TopographyViewer, useTopographyViewer } from "./viewer.js";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { TopographyDownload } from "./download.js";
import type { TopographySettings } from "./settings.js";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useBasemapViewer } from "@ogw_front/stores/basemap_helpers/viewer";

// A request not answered yet. Only its starter handles the answer, for the last update that wants it
interface RunningRequest {
  key: TopographyKey;
  wantedBy: BasemapBuildNumber;
  downloading: boolean;
  done: Promise<void>;
}

interface TopographyLayers extends Pick<TopographyViewer, "leaveViewer" | "syncOpacity"> {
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

function keyOf(asked: TopographyRequest): TopographyKey {
  return JSON.stringify(asked);
}

// The surface of the heights, one replacing the other. The same one is never asked twice
function useTopographyLayers(
  { eye, opacity, wanted }: Pick<TopographySettings, "eye" | "opacity" | "wanted">,
  { listProviders, download, tellNoHeights, tellMissing }: TopographyDownload,
): TopographyLayers {
  const numbers = useBuildNumbers();
  const { discardMap } = useBasemapViewer();
  const layer = shallowRef<TopographyLayer | undefined>(undefined);
  const addingId = ref<DataId | undefined>(undefined);
  const running = reactive(new Map<TopographyKey, RunningRequest>());
  const current = ref<TopographyKey | undefined>(undefined);
  const loading = computed(
    () =>
      eye.value && current.value !== undefined && running.get(current.value)?.downloading === true,
  );
  const viewer = useTopographyViewer(layer, eye, opacity);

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
    current.value = undefined;
    layer.value = undefined;
  }

  // From now on, the same request is asked again
  function release(request: RunningRequest): void {
    if (running.get(request.key) === request) {
      running.delete(request.key);
    }
  }

  async function replaceLayer(
    request: RunningRequest,
    surface: BasemapTopographyResponse,
  ): Promise<void> {
    try {
      await viewer.draw(surface);
    } catch (error) {
      // It must not stay registered without anyone tracking it
      await numbers.discard(request.wantedBy, surface.id, true);
      throw error;
    }
    if (!numbers.isLatest(request.wantedBy)) {
      release(request);
      await numbers.discard(request.wantedBy, surface.id, true);
      return;
    }
    const previousId = layer.value?.surface.id;
    layer.value = { key: request.key, surface };
    await viewer.syncOpacity();
    await discardLayer(previousId);
    tellMissing(surface.missing);
    await renderEveryViewer();
  }

  async function run(request: RunningRequest, asked: TopographyRequest): Promise<void> {
    const providers = await listProviders(asked);
    if (!numbers.isLatest(request.wantedBy)) {
      return;
    }
    if (providers.length === 0) {
      tellNoHeights();
      eye.value = false;
      await viewer.syncVisibility();
      return;
    }
    request.downloading = true;
    const surface = await download(asked, providers);
    request.downloading = false;
    if (numbers.isLatest(request.wantedBy)) {
      await replaceLayer(request, surface);
      return;
    }
    // No longer wanted. Even of a project left meanwhile: the back made it after its data were cleared
    release(request);
    await discardMap(surface.id, false);
  }

  async function handle(request: RunningRequest, asked: TopographyRequest): Promise<void> {
    try {
      await run(request, asked);
    } catch {
      // Already reported by the request feedback: the eye can be turned on again
      if (numbers.isLatest(request.wantedBy)) {
        eye.value = false;
        await viewer.syncVisibility();
      }
    } finally {
      release(request);
    }
  }

  // The same request still running answers for this one too
  async function ask(asked: TopographyRequest, wantedBy: BasemapBuildNumber): Promise<void> {
    const key = keyOf(asked);
    current.value = key;
    const same = running.get(key);
    if (same !== undefined) {
      same.wantedBy = wantedBy;
      await same.done;
      return;
    }
    const request = reactive<RunningRequest>({
      key,
      wantedBy,
      downloading: false,
      done: Promise.resolve(),
    });
    running.set(key, request);
    request.done = handle(request, asked);
    await request.done;
  }

  async function update(): Promise<void> {
    const wantedBy = numbers.start();
    const asked = wanted();
    if (asked === undefined) {
      // No georeferenced data any more
      const id = layer.value?.surface.id;
      forget();
      await discardLayer(id);
      return;
    }
    if (!eye.value || isReady()) {
      await viewer.syncVisibility();
      return;
    }
    await ask(asked, wantedBy);
  }

  // The viewer and the back clear the project
  function leaveProject(): void {
    numbers.leaveProject();
    running.clear();
    addingId.value = undefined;
    forget();
  }

  return {
    layer,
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
