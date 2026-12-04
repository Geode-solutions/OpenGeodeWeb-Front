import {
  type HybridViewerCamera,
  applySnapshot,
  useHybridViewerCamera,
} from "@ogw_internal/stores/hybrid_viewer/camera";
import {
  type HybridViewerCore,
  useHybridViewerCore,
} from "@ogw_internal/stores/hybrid_viewer/core";
import {
  type HybridViewerFilterSet,
  useHybridViewerFilterSet,
} from "@ogw_internal/stores/hybrid_viewer/filters_apply";
import {
  type HybridViewerHighlight,
  useHybridViewerHighlight,
} from "@ogw_internal/stores/hybrid_viewer/highlight";
import type {
  HybridViewerImportSnapshot,
  HybridViewerSnapshot,
} from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import {
  type HybridViewerScene,
  createLocalRenderWindow,
  useHybridViewerScene,
} from "@ogw_internal/stores/hybrid_viewer/scene";
import {
  type HybridViewerViewport,
  type ViewStreamLike,
  useHybridViewerViewport,
} from "@ogw_internal/stores/hybrid_viewer/viewport";
import {
  type HybridViewerZoomBox,
  useHybridViewerZoomBox,
} from "@ogw_internal/stores/hybrid_viewer/zoom_box";
import {
  copiedCamera,
  restoreViewer,
  shownViewer,
} from "@ogw_internal/stores/hybrid_viewer/restore";

import { Status } from "@ogw_front/utils/status";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { isViewerScopeAlive } from "@ogw_internal/stores/viewers/viewer_scope";
import { trackLocalCamera } from "@ogw_internal/stores/hybrid_viewer/camera_follow";
import { useHybridViewerBrightness } from "@ogw_internal/stores/hybrid_viewer/brightness";
import { useHybridViewerRuler } from "@ogw_internal/stores/hybrid_viewer/ruler";
import { useViewerStore } from "@ogw_front/stores/viewer";

interface HybridViewerStoreActions {
  initHybridViewer: () => Promise<void>;
  exportStores: () => HybridViewerSnapshot;
  importStores: (snapshot: HybridViewerImportSnapshot | undefined) => Promise<void>;
}

type HybridViewerStoreSetup = HybridViewerStoreActions &
  Omit<HybridViewerCore, "viewStream"> &
  ReturnType<typeof useHybridViewerBrightness> &
  HybridViewerScene &
  HybridViewerViewport &
  HybridViewerFilterSet &
  HybridViewerHighlight &
  ReturnType<typeof useHybridViewerRuler> &
  HybridViewerCamera &
  HybridViewerZoomBox;

// oxlint-disable max-lines-per-function, max-statements
function setupHybridViewerStore(viewerId: ViewerId): HybridViewerStoreSetup {
  const viewerStore = useViewerStore();
  const { genericRenderWindow, status, is_moving, is_picking, remoteRender } =
    useHybridViewerCore(viewerId);
  let imageStyle: CSSStyleDeclaration | undefined = undefined;

  const brightnessStore = useHybridViewerBrightness(viewerId);
  const sceneStore = useHybridViewerScene(viewerId);
  const filtersStore = useHybridViewerFilterSet(viewerId);
  const highlightStore = useHybridViewerHighlight(viewerId);
  const rulerStore = useHybridViewerRuler(viewerId);
  const cameraStore = useHybridViewerCamera(viewerId);
  const viewportStore = useHybridViewerViewport(viewerId);
  const zoomBoxStore = useHybridViewerZoomBox(viewerId);

  const is_cursor_crosshair = computed(() => is_picking.value || rulerStore.is_ruler_active.value);

  watch(is_cursor_crosshair, (value) => {
    if (!genericRenderWindow.value) {
      return;
    }
    // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
    const webGLRenderWindow = genericRenderWindow.value.getApiSpecificRenderWindow();
    // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
    const openGLRenderWindow = webGLRenderWindow as unknown as {
      getCanvas: () => HTMLCanvasElement;
    };
    const canvas = openGLRenderWindow.getCanvas();
    if (canvas.parentElement) {
      canvas.parentElement.style.cursor = value ? "crosshair" : "default";
    }
  });

  async function initHybridViewer(): Promise<void> {
    if (status.value !== Status.NOT_CREATED) {
      return;
    }
    status.value = Status.CREATING;
    // The local camera overwrites the camera options, which a duplicated viewer holds before it is shown
    const camera_copy = copiedCamera(viewerId);
    genericRenderWindow.value = createLocalRenderWindow();
    const webGLRenderWindow =
      // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
      genericRenderWindow.value.getApiSpecificRenderWindow() as unknown as {
        getReferenceByName: (name: string) => { style: CSSStyleDeclaration };
        setBackgroundImage: (image: unknown) => void;
      };
    imageStyle = webGLRenderWindow.getReferenceByName("bgImage").style;
    Object.assign(imageStyle, {
      transition: "opacity 0.1s ease-in",
      zIndex: 1,
    });
    await viewerStore.ws_connect();
    // The viewer may be closed while the awaits below run: its view must not be created for a viewer that is gone
    if (!isViewerScopeAlive(viewerId)) {
      return;
    }
    const { view_id, content } = await shownViewer(viewerId);
    if (!isViewerScopeAlive(viewerId)) {
      return;
    }
    // oxlint-disable-next-line no-unsafe-type-assertion -- trusted @kitware/vtk.js WebSocket client API boundary.
    const clientApi = viewerStore.client as unknown as {
      getImageStream: () => {
        createViewStream: (id: string) => ViewStreamLike;
      };
    };
    const imageStream = clientApi.getImageStream();
    // All the views share one image topic: the view stream only takes the images of the viewer's own view
    viewportStore.viewStream.value = imageStream.createViewStream(view_id);
    viewportStore.viewStream.value?.onImageReady((event: { image: unknown }) => {
      if (is_moving.value) {
        return;
      }
      // oxlint-disable no-unsafe-type-assertion -- image payload shape is guaranteed by the viewer's onImageReady contract.
      const latestImage = event.image as typeof brightnessStore.latestImage.value;
      // oxlint-enable no-unsafe-type-assertion
      brightnessStore.latestImage.value = latestImage;
      webGLRenderWindow.setBackgroundImage(event.image);
      if (imageStyle) {
        imageStyle.opacity = "1";
      }
      if (latestImage) {
        viewportStore.imageReceived(latestImage.width, latestImage.height);
      }
    });
    const renderer = genericRenderWindow.value.getRenderer();
    const camera = renderer.getActiveCamera();
    trackLocalCamera(viewerId, camera);
    await viewportStore.prepareWhile(async () => {
      await restoreViewer(viewerId, content, camera_copy);
    });
    // The scope disposal that already ran could not delete a stream created after it
    if (!isViewerScopeAlive(viewerId)) {
      viewportStore.viewStream.value?.delete();
      viewportStore.viewStream.value = undefined;
      return;
    }
    status.value = Status.CREATED;
  }

  // The camera options follow the local camera, see trackLocalCamera
  function exportStores(): HybridViewerSnapshot {
    return {
      zScale: sceneStore.zScale.value,
      camera_options: cameraStore.camera_options,
      filters: filtersStore.exportFilters(),
    };
  }

  // The tools are only set here: the viewer applies them once the project data and styles are restored
  async function importStores(snapshot: HybridViewerImportSnapshot | undefined): Promise<void> {
    await applySnapshot(viewerId, snapshot);
    if (snapshot) {
      filtersStore.importFilters(snapshot.filters);
    }
  }

  return {
    genericRenderWindow,
    status,
    is_moving,
    is_picking,
    initHybridViewer,
    remoteRender,
    exportStores,
    importStores,
    ...brightnessStore,
    ...sceneStore,
    ...viewportStore,
    ...filtersStore,
    ...highlightStore,
    ...rulerStore,
    ...cameraStore,
    ...zoomBoxStore,
  };
}

type HybridViewerStoreDefinition = ReturnType<typeof defineStore<string, HybridViewerStoreSetup>>;

// A viewer keeps the store definition it was given first
const hybridViewerStoreDefinitions = new Map<ViewerId, HybridViewerStoreDefinition>();

// Each viewer has its own viewer: its own render window, view and camera
function useHybridViewerStore(viewerId: ViewerId): ReturnType<HybridViewerStoreDefinition> {
  let definition = hybridViewerStoreDefinitions.get(viewerId);
  if (!definition) {
    definition = defineStore(`hybridViewer-${viewerId}`, () => setupHybridViewerStore(viewerId));
    hybridViewerStoreDefinitions.set(viewerId, definition);
  }
  return definition();
}

export { useHybridViewerStore };
