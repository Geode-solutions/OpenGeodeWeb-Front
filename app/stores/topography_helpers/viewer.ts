import type { Ref, ShallowRef } from "vue";
import { coalesced, ignoreError, restoreCameras } from "@ogw_front/stores/basemap_helpers/viewer";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { TopographyLayer } from "./types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { useViewersStore } from "@ogw_front/stores/viewers";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const { mesh, viewer } = viewer_schemas.opengeodeweb_viewer;

interface TopographyViewer {
  // Draws the surface in every viewer, as the maps: it is never a data of the project
  draw: (surface: Readonly<TopographyLayer["surface"]>) => Promise<void>;
  // Every viewer shows or hides the layer as the eye says. Best effort: a failure is already reported
  syncVisibility: () => Promise<void>;
  // The same for its opacity
  syncOpacity: () => Promise<void>;
  // The viewer keeps nothing of it, the back keeps its files
  leaveViewer: (dataId: DataId) => Promise<void>;
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useTopographyViewer(
  layer: ShallowRef<TopographyLayer | undefined>,
  eye: Ref<boolean>,
  opacity: Ref<Opacity>,
): TopographyViewer {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const viewersStore = useViewersStore();

  async function addTo(viewerIds: readonly ViewerId[], dataId: DataId): Promise<void> {
    await Promise.all(
      viewerIds.map(async (viewerId) => {
        await viewerStore.request({
          schema: viewer.add_to_viewer,
          params: { viewer_id: viewerId, id: dataId },
        });
      }),
    );
  }

  async function draw(surface: Readonly<TopographyLayer["surface"]>): Promise<void> {
    await dataStore.registerObject(surface.id, surface.name);
    await addTo(viewersStore.viewerIdList, surface.id);
    await restoreCameras();
  }

  async function sendVisibility(): Promise<void> {
    const dataId = layer.value?.surface.id;
    if (dataId === undefined) {
      return;
    }
    await Promise.all(
      viewersStore.viewerIdList.map(async (viewerId) => {
        await viewerStore.request({
          schema: mesh.visibility,
          params: { viewer_id: viewerId, id: dataId, visibility: eye.value },
        });
      }),
    );
    await renderEveryViewer();
  }

  const syncVisibility = coalesced(async () => {
    await sendVisibility().catch(ignoreError);
  });

  async function sendOpacity(): Promise<void> {
    const dataId = layer.value?.surface.id;
    if (dataId === undefined) {
      return;
    }
    await Promise.all(
      viewersStore.viewerIdList.map(async (viewerId) => {
        await viewerStore.request({
          schema: mesh.polygons.opacity,
          params: { viewer_id: viewerId, id: dataId, opacity: opacity.value },
        });
      }),
    );
    await renderEveryViewer();
  }

  // A slider dragged sends its last value, not each of them
  const syncOpacity = coalesced(async () => {
    await sendOpacity().catch(ignoreError);
  });

  async function leaveViewer(dataId: DataId): Promise<void> {
    await dataStore.deregisterObject(dataId).catch(ignoreError);
  }

  // A viewer opened after the download
  watch(
    () => viewersStore.viewerIdList,
    async (viewerIds, previousIds) => {
      const opened = viewerIds.filter((viewerId) => !previousIds.includes(viewerId));
      if (layer.value === undefined || opened.length === 0) {
        return;
      }
      await addTo(opened, layer.value.surface.id).catch(ignoreError);
      await syncVisibility();
      await syncOpacity();
    },
  );

  return { draw, syncVisibility, syncOpacity, leaveViewer };
}

export type { TopographyViewer };
export { useTopographyViewer };
