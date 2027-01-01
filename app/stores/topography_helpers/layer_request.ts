import type { Ref, ShallowRef } from "vue";
import { type TopographyViewer, renderViewers } from "./viewer.js";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { BuildNumbers } from "@ogw_front/stores/basemap_helpers/build_numbers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { RunningRequest } from "./running_requests.js";
import type { TopographyDownload } from "./download.js";
import type { TopographyLayer } from "./types.js";
import { useBasemapViewer } from "@ogw_front/stores/basemap_helpers/viewer";

// What a request works on
interface LayerRequestContext {
  layer: ShallowRef<TopographyLayer | undefined>;
  eye: Ref<boolean>;
  numbers: BuildNumbers;
  viewer: TopographyViewer;
  // From then on, the same request is asked again
  release: (request: RunningRequest) => void;
  discardLayer: (id: DataId | undefined) => Promise<void>;
  topographyDownload: TopographyDownload;
}

type HandleRequest = (request: RunningRequest) => Promise<void>;

// The surface downloaded becomes the layer, unless it is no longer wanted once it is drawn
function useReplaceLayer({
  layer,
  numbers,
  viewer,
  release,
  discardLayer,
  topographyDownload,
}: LayerRequestContext): (
  request: RunningRequest,
  surface: BasemapTopographyResponse,
) => Promise<void> {
  return async (request, surface) => {
    try {
      await viewer.draw(surface);
    } catch (error) {
      // It must not stay registered without anyone tracking it
      await numbers.discard(request.wantedBy, surface.id, true);
      throw error;
    }
    // Released first: what follows takes time, and the surface may be added meanwhile
    release(request);
    if (!numbers.isLatest(request.wantedBy)) {
      await numbers.discard(request.wantedBy, surface.id, true);
      await renderViewers();
      return;
    }
    const previousId = layer.value?.surface.id;
    layer.value = { key: request.key, surface };
    await viewer.showDrawn();
    await discardLayer(previousId);
    topographyDownload.tellMissing(surface.missing);
    await renderViewers();
  };
}

// Downloads and shows what a request asks for
function useLayerRequest(context: LayerRequestContext): HandleRequest {
  const { eye, numbers, viewer, release } = context;
  const { listProviders, download, tellNoHeights } = context.topographyDownload;
  const { discardMap } = useBasemapViewer();
  const replaceLayer = useReplaceLayer(context);

  // Released first: the eye may be turned on again while the viewer hides the layer
  async function turnOff(request: RunningRequest): Promise<void> {
    release(request);
    eye.value = false;
    await viewer.setVisible(false);
  }

  async function run(request: RunningRequest): Promise<void> {
    const { asked } = request;
    const providers = await listProviders(asked);
    if (!numbers.isLatest(request.wantedBy)) {
      return;
    }
    if (providers.length === 0) {
      tellNoHeights();
      await turnOff(request);
      return;
    }
    request.downloading = true;
    const surface = await download(asked, providers);
    if (numbers.isLatest(request.wantedBy)) {
      await replaceLayer(request, surface);
      return;
    }
    // No longer wanted. Even of a project left meanwhile: the back made it after its data were cleared
    release(request);
    await discardMap(surface.id, false);
  }

  return async (request) => {
    try {
      await run(request);
    } catch {
      // Already reported by the request feedback: the eye can be turned on again
      if (numbers.isLatest(request.wantedBy)) {
        await turnOff(request);
      }
    } finally {
      release(request);
    }
  };
}

export { useLayerRequest };
