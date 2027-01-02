import type { Ref, ShallowRef } from "vue";
import type { TopographyLayer, TopographyProvider } from "./types.js";
import type { BasemapTopographyResponse } from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { BuildNumbers } from "@ogw_front/stores/basemap_helpers/build_numbers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GroundCovers } from "./ground_covers.js";
import type { RunningRequest } from "./running_requests.js";
import type { TopographyDownload } from "./download.js";
import type { TopographyViewer } from "./viewer.js";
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
  covers: Pick<GroundCovers, "drop" | "prepare">;
  // From then on, the same request is asked again
  release: (request: RunningRequest) => void;
  discardLayer: (id: DataId | undefined) => Promise<void>;
  topographyDownload: TopographyDownload;
}

type IsSilent = (error: unknown) => boolean;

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

// The surface shown stays: it is enough, or there is nothing where the view goes. Only for a surface that does not come:
// Once there, one the viewers cannot draw would be downloaded again at each rest
function isSilentFailure({ live }: RunningRequest, error: unknown): boolean {
  return live !== undefined && (live.isInside || toErrorResponse(error).code === NOT_FOUND);
}

async function readLayer(
  { layer, numbers }: LayerRequestContext,
  request: RunningRequest,
  surface: BasemapTopographyResponse,
): Promise<TopographyLayer> {
  try {
    return layerOf(request, surface, layer.value);
  } catch (error) {
    // Its light file cannot be read: no request failed, so nothing else reports it
    reportError(`reading of ${surface.name}`, error);
    await numbers.discard(request.wantedBy, surface.id, false);
    throw error;
  }
}

// The surface downloaded becomes the layer once its maps are ready, unless it is no longer wanted by then
function useReplaceLayer(
  context: LayerRequestContext,
): (request: RunningRequest, surface: BasemapTopographyResponse) => Promise<void> {
  const { layer, numbers, viewer, covers, release, discardLayer, topographyDownload } = context;
  return async (request, surface) => {
    const drawn = await readLayer(context, request, surface);
    try {
      await viewer.draw(surface);
    } catch (error) {
      // It must not stay registered without anyone tracking it
      await numbers.discard(request.wantedBy, surface.id, true);
      throw error;
    }
    // The former surface stays meanwhile, and the same request is this one
    await covers.prepare(drawn, () => isWanted(context, request, surface));
    await viewer.serve(surface);
    // Released first: what follows takes time, and the surface may be added meanwhile
    release(request);
    if (!isWanted(context, request, surface)) {
      covers.drop();
      await numbers.discard(request.wantedBy, surface.id, true);
      return;
    }
    const previousId = layer.value?.surface.id;
    await viewer.show(drawn);
    if (request.live === undefined) {
      topographyDownload.tellMissing(surface.missing);
    }
    await discardLayer(previousId);
  };
}

// The download of a request, whose providers that do not answer are told
function useDownload({
  numbers,
  topographyDownload: { download, unanswered },
}: LayerRequestContext): (
  request: RunningRequest,
  providers: readonly TopographyProvider[],
  isSilent: IsSilent,
) => Promise<BasemapTopographyResponse> {
  return async (request, providers, isSilent) => {
    try {
      const surface = await download(request.asked, providers, isSilent);
      request.live?.onAnswer(surface);
      if (numbers.isLatest(request.wantedBy)) {
        unanswered.answered(providers, surface.failed_sources);
      }
      return surface;
    } catch (error) {
      if (numbers.isLatest(request.wantedBy)) {
        unanswered.failed(providers, error);
      }
      throw error;
    }
  };
}

// Downloads and shows what a request asks for
function useLayerRequest(context: LayerRequestContext): HandleRequest {
  const { layer, eye, numbers, viewer, release } = context;
  const { listProviders, tellNoHeights } = context.topographyDownload;
  const download = useDownload(context);
  const { discardMap } = useBasemapViewer();
  const replaceLayer = useReplaceLayer(context);

  // Released first: the eye may be turned on again while the viewer hides the layer
  async function turnOff(request: RunningRequest): Promise<void> {
    release(request);
    eye.value = false;
    await viewer.setVisible(false);
  }

  async function run(request: RunningRequest, isSilent: IsSilent): Promise<void> {
    const listed = await listProviders(request.asked, isSilent);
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
    const surface = await download(request, providers, isSilent);
    if (isWanted(context, request, surface)) {
      await replaceLayer(request, surface);
      return;
    }
    // No longer wanted. Even of a project left meanwhile: the back made it after its data were cleared
    release(request);
    await discardMap(surface.id, false);
  }

  return async (request) => {
    let wasSilent = false;
    function isSilent(error: unknown): boolean {
      wasSilent = isSilentFailure(request, error);
      return wasSilent;
    }
    try {
      await run(request, isSilent);
    } catch {
      // Already reported, unless it is silent
      if (!numbers.isLatest(request.wantedBy)) {
        return;
      }
      request.live?.onFailure(wasSilent);
      // What is shown stays. Without anything shown, the eye can be turned on again
      if (layer.value === undefined || !viewer.visible.value) {
        await turnOff(request);
      }
    } finally {
      release(request);
    }
  };
}

export { useLayerRequest };
