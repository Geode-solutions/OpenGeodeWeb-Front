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

type Surface = TopographyLayer["surface"];

interface TopographyViewer {
  // Draws the surface in every viewer, as the maps: it is never a data of the project
  draw: (surface: Surface) => Promise<void>;
  // The surface just drawn is the layer: every viewer shows it, the ones opened meanwhile too
  showDrawn: () => Promise<void>;
  // What the viewers show of the layer, which is not the eye while another surface is downloaded
  visible: Readonly<Ref<boolean>>;
  // Every viewer shows or hides the layer. Best effort: a failure is already reported
  setVisible: (value: boolean) => Promise<void>;
  // The same for its opacity
  syncOpacity: () => Promise<void>;
  // The viewer keeps nothing of it, the back keeps its files
  leaveViewer: (dataId: DataId) => Promise<void>;
}

// Best effort: a viewer that is not rendered changes nothing for the layer
async function renderViewers(): Promise<void> {
  await renderEveryViewer().catch(ignoreError);
}

// The stores are taken once: a call still running after a project reset reaches its own stores
function useTopographyViewer(
  layer: ShallowRef<TopographyLayer | undefined>,
  opacity: Ref<Opacity>,
): TopographyViewer {
  const dataStore = useDataStore();
  const viewerStore = useViewerStore();
  const viewersStore = useViewersStore();
  const visible = ref(false);
  // The viewers asked to draw each surface, once each: false for the ones that refused it
  const askedViewers = new WeakMap<Surface, Map<ViewerId, boolean>>();

  function isOpen(viewerId: ViewerId): boolean {
    return viewersStore.viewerIdList.includes(viewerId);
  }

  // The viewers that have the surface, or are getting it
  function servedViewers(surface: Surface): ViewerId[] {
    return [...(askedViewers.get(surface) ?? [])]
      .filter(([, accepted]) => accepted)
      .map(([viewerId]) => viewerId);
  }

  // Each viewer on its own: one that fails does not keep the others from the surface
  async function serve(surface: Surface): Promise<unknown[]> {
    const asked = askedViewers.get(surface) ?? new Map<ViewerId, boolean>();
    askedViewers.set(surface, asked);
    const failures: unknown[] = [];
    await Promise.all(
      viewersStore.viewerIdList
        .filter((viewerId) => !asked.has(viewerId))
        .map(async (viewerId) => {
          asked.set(viewerId, true);
          try {
            await viewerStore.request({
              schema: viewer.add_to_viewer,
              params: { viewer_id: viewerId, id: surface.id },
            });
          } catch (error) {
            asked.set(viewerId, false);
            // A viewer closed meanwhile does not count
            if (isOpen(viewerId)) {
              failures.push(error);
            }
          }
        }),
    );
    return failures;
  }

  async function draw(surface: Surface): Promise<void> {
    await dataStore.registerObject(surface.id, surface.name);
    const failures = await serve(surface);
    if (failures.length > 0 && servedViewers(surface).length === 0) {
      throw failures[0];
    }
    await restoreCameras();
  }

  // Each viewer that has the layer, on its own, then every viewer is rendered
  async function send(
    request: (viewerId: ViewerId, dataId: DataId) => Promise<unknown>,
  ): Promise<void> {
    const surface = layer.value?.surface;
    if (surface === undefined) {
      return;
    }
    const served = servedViewers(surface).filter((viewerId) => isOpen(viewerId));
    await Promise.all(
      served.map(async (viewerId) => {
        await request(viewerId, surface.id).catch(ignoreError);
      }),
    );
    await renderViewers();
  }

  const syncVisibility = coalesced(async () => {
    await send(async (viewer_id, id) => {
      const params = { viewer_id, id, visibility: visible.value };
      await viewerStore.request({ schema: mesh.visibility, params });
    });
  });

  // A slider dragged sends its last value, not each of them
  const syncOpacity = coalesced(async () => {
    await send(async (viewer_id, id) => {
      const params = { viewer_id, id, opacity: opacity.value };
      await viewerStore.request({ schema: mesh.polygons.opacity, params });
    });
  });

  async function setVisible(value: boolean): Promise<void> {
    visible.value = value;
    await syncVisibility();
  }

  // The viewers opened since the layer was drawn
  async function serveOpened(): Promise<void> {
    const surface = layer.value?.surface;
    if (surface !== undefined) {
      await serve(surface);
      await syncVisibility();
      await syncOpacity();
    }
  }

  async function showDrawn(): Promise<void> {
    visible.value = true;
    await serveOpened();
  }

  async function leaveViewer(dataId: DataId): Promise<void> {
    await dataStore.deregisterObject(dataId).catch(ignoreError);
  }

  watch(() => viewersStore.viewerIdList, serveOpened);

  return { draw, showDrawn, visible, setVisible, syncOpacity, leaveViewer };
}

export type { TopographyViewer };
export { renderViewers, useTopographyViewer };
