import type { Ref, ShallowRef } from "vue";
import { type TopographyViewer, renderViewers } from "./viewer.js";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { BuildNumbers } from "@ogw_front/stores/basemap_helpers/build_numbers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { RunningRequest } from "./running_requests.js";
import type { TopographyDownload } from "./download.js";
import type { TopographyLayer } from "./types.js";
import { layerOf } from "./surface_layer.js";
import { reportError } from "@ogw_internal/utils/error_feedback";
import { toErrorResponse } from "@ogw_shared/utils/error_response";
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

const NOT_FOUND = 404;

type HandleRequest = (request: RunningRequest) => Promise<void>;

// A surface that follows the view may also have become useless
function isWanted(
  { numbers }: LayerRequestContext,
  { wantedBy, live }: RunningRequest,
  surface: BasemapTopographyResponse,
): boolean {
  return numbers.isLatest(wantedBy) && live?.isUseful(surface) !== false;
}

// The surface shown stays: it is enough, or there is nothing where the view goes
function isSilentFailure({ live }: RunningRequest, error: unknown): boolean {
  return live !== undefined && (live.isInside || toErrorResponse(error).code === NOT_FOUND);
}

async function readLayer(
  { layer, numbers }: LayerRequestContext,
  request: RunningRequest,
  surface: BasemapTopographyResponse,
): Promise<TopographyLayer> {
  try {
    return layerOf(request, surface, layer.value?.project);
  } catch (error) {
    // Its light file cannot be read: no request failed, so nothing else reports it
    reportError(`reading of ${surface.name}`, error);
    await numbers.discard(request.wantedBy, surface.id, false);
    throw error;
  }
}

// The surface downloaded becomes the layer, unless it is no longer wanted once it is drawn
function useReplaceLayer(
  context: LayerRequestContext,
): (request: RunningRequest, surface: BasemapTopographyResponse) => Promise<void> {
  const { layer, numbers, viewer, release, discardLayer, topographyDownload } = context;
  return async (request, surface) => {
    const drawn = await readLayer(context, request, surface);
    try {
      await viewer.draw(surface);
    } catch (error) {
      // It must not stay registered without anyone tracking it
      await numbers.discard(request.wantedBy, surface.id, true);
      throw error;
    }
    // Released first: what follows takes time, and the surface may be added meanwhile
    release(request);
    if (!isWanted(context, request, surface)) {
      await numbers.discard(request.wantedBy, surface.id, true);
      await renderViewers();
      return;
    }
    const previousId = layer.value?.surface.id;
    layer.value = drawn;
    await viewer.showDrawn();
    await discardLayer(previousId);
    if (request.live === undefined) {
      topographyDownload.tellMissing(surface.missing);
    }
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
    function isSilent(error: unknown): boolean {
      return isSilentFailure(request, error);
    }
    const listed = await listProviders(asked, isSilent);
    if (!numbers.isLatest(request.wantedBy)) {
      return;
    }
    const providers = request.live?.choose(listed) ?? listed;
    if (providers.length === 0 && request.live !== undefined) {
      return;
    }
    if (providers.length === 0) {
      tellNoHeights();
      await turnOff(request);
      return;
    }
    request.downloading = true;
    const surface = await download(asked, providers, isSilent);
    if (isWanted(context, request, surface)) {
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
    } catch (error) {
      // Already reported, unless it is silent
      if (!numbers.isLatest(request.wantedBy)) {
        return;
      }
      request.live?.onFailure(isSilentFailure(request, error));
      // What is shown stays. Without anything shown, the eye can be turned on again
      if (!viewer.visible.value) {
        await turnOff(request);
      }
    } finally {
      release(request);
    }
  };
}

export { useLayerRequest };
