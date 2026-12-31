import back_schemas, {
  type BasemapBuildResponse,
} from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import type { BasemapId } from "@ogw_front/types/identifiers";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataName } from "@ogw_front/types/data";
import type { MapStyle } from "@ogw_front/utils/basemap_tree";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

interface Layer {
  map: MapStyle;
  visible: boolean;
  opacity: Opacity;
  crop: boolean;
}

function ignoreError(): void {
  // Already reported by the request feedback
}

interface MapToShow {
  response: BasemapBuildResponse;
  name: DataName;
  layers: Layer[];
  dataIds: DataId[];
}

// A detail sharpens the base map in the viewer whose camera asked for it
interface DetailOf {
  basemapId: BasemapId;
  viewerId: ViewerId;
}

// The viewer moves its camera to the first thing a scene shows: it takes the one of the app back.
// Best effort: a viewer that refuses its camera keeps its own, the map is shown anyway
async function restoreCameras(): Promise<void> {
  await Promise.all(
    useViewersStore().viewerIdList.map(async (viewerId) => {
      const hybridViewerStore = useHybridViewerStore(viewerId);
      if (hybridViewerStore.genericRenderWindow.value !== undefined) {
        await hybridViewerStore.syncRemoteCameraAsync(false).catch(ignoreError);
      }
    }),
  );
}

interface BasemapViewer {
  discardMap: (id: BasemapId, registered: boolean) => Promise<void>;
  sendLayers: (id: BasemapId, layers: Layer[]) => Promise<void>;
  sendDrape: (id: BasemapId, dataIds: DataId[]) => Promise<void>;
  showMap: (map: Readonly<MapToShow>, detailOf?: DetailOf) => Promise<void>;
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useBasemapViewer(): BasemapViewer {
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();

  // Best effort: a map left behind is only a leftover, never an error to show twice.
  // A registered map leaves the viewer before the back deletes its files
  async function discardMap(id: BasemapId, registered: boolean): Promise<void> {
    if (registered) {
      await dataStore.deregisterObject(id).catch(ignoreError);
    }
    await backStore
      .request({ schema: back_schemas.opengeodeweb_back.basemap.delete, params: { id } })
      .catch(ignoreError);
  }

  // The viewer recomposes its textures: no download, no new mesh
  async function sendLayers(id: BasemapId, layers: Layer[]): Promise<void> {
    await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.mesh.basemap_layers,
      params: { id, layers },
    });
  }

  // The viewer drapes the map on the top surfaces of the data
  async function sendDrape(id: BasemapId, dataIds: DataId[]): Promise<void> {
    await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.mesh.basemap_drape,
      params: { id, data_ids: dataIds },
    });
  }

  // Registers a built map, shows it with the layers and drapes the top surfaces of the data.
  // The viewer puts a base map in every viewer; a detail goes in its own viewer only
  async function showMap(
    { response, name, layers, dataIds }: Readonly<MapToShow>,
    detailOf?: DetailOf,
  ): Promise<void> {
    await dataStore.registerObject(response.id, name);
    if (detailOf) {
      await viewerStore.request({
        schema: viewer_schemas.opengeodeweb_viewer.viewer.add_to_viewer,
        params: { viewer_id: detailOf.viewerId, id: response.id },
      });
    }
    await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.mesh.apply_basemap,
      params: {
        id: response.id,
        columns: response.columns,
        rows: response.rows,
        attribution: response.attribution,
        maps: response.maps,
        layers,
        detail_of: detailOf?.basemapId,
      },
    });
    await sendDrape(response.id, dataIds);
  }

  return { discardMap, sendLayers, sendDrape, showMap };
}

// At most one run at a time: calls made meanwhile (a slider dragged) run once more when it
// Returns, with the latest states
function coalesced(run: () => Promise<void>): () => Promise<void> {
  let running: Promise<void> | undefined = undefined;
  let again = false;
  async function latest(): Promise<void> {
    again = false;
    await run();
    if (again) {
      await latest();
    }
  }
  return async () => {
    if (running !== undefined) {
      again = true;
      await running;
      return;
    }
    running = latest();
    try {
      await running;
    } finally {
      running = undefined;
      again = false;
    }
  };
}

export type { DetailOf, Layer };
export { coalesced, ignoreError, restoreCameras, useBasemapViewer };
