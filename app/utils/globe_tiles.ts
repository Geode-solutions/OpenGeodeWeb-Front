import type { GetResourceResponse, RequestParameters } from "maplibre-gl";
import { $fetch } from "ofetch";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { useBackStore } from "@ogw_front/stores/back";
import { withInstanceToken } from "@ogw_internal/utils/instance_token";

// What the back tells of the satellite imagery of the globe
interface GlobeImagery {
  attribution: string;
  maxZoom: number;
}

const GLOBE_PROTOCOL = "globe";
const GLOBE_TILES = `${GLOBE_PROTOCOL}://{z}/{x}/{y}`;
const NOT_FOUND = 404;
// The last tile the back did not have
let missingTile: string | undefined = undefined;

// MapLibre shows the parent of a tile missing with this status, without reporting an error
class MissingTileError extends Error {
  public override readonly name = "MissingTileError";
  public readonly status = NOT_FOUND;
}

// The browser never asks the provider itself. A globe asks for many tiles and does without the missing
// Ones: they go neither through the busy counter nor the feedback of the store
async function loadGlobeTile(
  { url }: RequestParameters,
  { signal }: AbortController,
): Promise<GetResourceResponse<ArrayBuffer>> {
  const [z, x, y] = url.slice(`${GLOBE_PROTOCOL}://`.length).split("/").map(Number);
  try {
    const data = await $fetch(back_schemas.opengeodeweb_back.basemap.tile.$id, {
      baseURL: useBackStore().base_url,
      method: "POST",
      headers: withInstanceToken({ instance_token: true }),
      body: { z, x, y },
      responseType: "arrayBuffer",
      signal,
    });
    return { data };
  } catch (error) {
    signal.throwIfAborted();
    missingTile = url;
    throw new MissingTileError(`No tile ${url}`, { cause: error });
  }
}

// Asks the last missing tile again, if any. Tells whether it came
async function retryMissingTile(): Promise<boolean> {
  if (missingTile === undefined) {
    return false;
  }
  const url = missingTile;
  missingTile = undefined;
  try {
    await loadGlobeTile({ url }, new AbortController());
    return true;
  } catch {
    return false;
  }
}

// Undefined when the back does not answer: the globe then only shows the land, without any imagery to credit
async function loadGlobeImagery(): Promise<GlobeImagery | undefined> {
  try {
    const { attribution, max_zoom: maxZoom } = await useBackStore().request(
      { schema: back_schemas.opengeodeweb_back.basemap.globe },
      { skip_feedback_error: true },
    );
    return { attribution, maxZoom };
  } catch {
    return undefined;
  }
}

export { GLOBE_PROTOCOL, GLOBE_TILES, loadGlobeImagery, loadGlobeTile, retryMissingTile };
export type { GlobeImagery };
