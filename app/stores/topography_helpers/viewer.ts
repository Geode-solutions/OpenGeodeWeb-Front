import type { Ref, ShallowRef } from "vue";
import { type SurfaceRequest, useSurfaceRequests } from "./surface_requests.js";
import { coalesced, ignoreError, restoreCameras } from "@ogw_front/stores/basemap_helpers/viewer";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { GroundCovers } from "./ground_covers.js";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { TopographyLayer } from "./types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { renderEveryViewer } from "@ogw_front/utils/render_every_viewer";
import { useDataStore } from "@ogw_front/stores/data";
import { useViewersStore } from "@ogw_front/stores/viewers";

type Surface = TopographyLayer["surface"];

interface TopographyViewer {
  // Every viewer gets the surface, hidden, as the maps: it is never a data of the project
  draw: (surface: Surface) => Promise<void>;
  // The viewers opened since it was drawn get it too
  serve: (surface: Surface) => Promise<unknown[]>;
  // The surface drawn is the layer: it takes the place of the former one in one picture, with its maps
  show: (drawn: TopographyLayer) => Promise<void>;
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
  covers: Pick<GroundCovers, "drape">,
): TopographyViewer {
  const dataStore = useDataStore();
  const requests = useSurfaceRequests(opacity);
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
            await requests.addHidden(viewerId, surface.id);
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

  // Each viewer that has the surface, on its own
  async function send(surface: Surface | undefined, request: SurfaceRequest): Promise<void> {
    if (surface === undefined) {
      return;
    }
    const served = servedViewers(surface).filter((viewerId) => isOpen(viewerId));
    await Promise.all(
      served.map(async (viewerId) => {
        await request(viewerId, surface.id).catch(ignoreError);
      }),
    );
  }

  const syncVisibility = coalesced(async () => {
    await send(layer.value?.surface, visible.value ? requests.show : requests.hide);
    await renderViewers();
  });

  // A slider dragged sends its last value, not each of them
  const syncOpacity = coalesced(async () => {
    await send(layer.value?.surface, requests.sendOpacity);
    await renderViewers();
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
      await syncOpacity();
      await syncVisibility();
    }
  }

  async function show(drawn: TopographyLayer): Promise<void> {
    const former = layer.value?.surface;
    layer.value = drawn;
    visible.value = true;
    // All sent before any answer: no picture is rendered in between
    await Promise.all([
      covers.drape(),
      send(drawn.surface, requests.sendOpacity),
      send(drawn.surface, requests.show),
      send(former, requests.hide),
    ]);
    await renderViewers();
  }

  async function leaveViewer(dataId: DataId): Promise<void> {
    await dataStore.deregisterObject(dataId).catch(ignoreError);
  }

  watch(() => viewersStore.viewerIdList, serveOpened);

  return { draw, serve, show, visible, setVisible, syncOpacity, leaveViewer };
}

export type { TopographyViewer };
export { renderViewers, useTopographyViewer };
