import {
  type CameraSnapshot,
  type HybridViewerCamera,
  applySnapshot,
  useHybridViewerCamera,
} from "@ogw_internal/stores/hybrid_viewer/camera";
import {
  type HybridViewerCore,
  useHybridViewerCore,
} from "@ogw_internal/stores/hybrid_viewer/core";
import {
  type HybridViewerHighlight,
  useHybridViewerHighlight,
} from "@ogw_internal/stores/hybrid_viewer/highlight";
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
import { copiedCamera, restoreScene, shownScene } from "@ogw_internal/stores/hybrid_viewer/restore";
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { getCameraOptions } from "@ogw_internal/stores/hybrid_viewer/camera_animation";
import { useHybridViewerBrightness } from "@ogw_internal/stores/hybrid_viewer/brightness";
import { useHybridViewerFilters } from "@ogw_internal/stores/hybrid_viewer/filters";
import { useHybridViewerRuler } from "@ogw_internal/stores/hybrid_viewer/ruler";

import { Status } from "@ogw_front/utils/status";
import { useViewerStore } from "@ogw_front/stores/viewer";

interface HybridViewerStoreActions {
  initHybridViewer: () => Promise<void>;
  exportStores: () => {
    zScale: number;
    camera_options: CameraOptions | Record<string, unknown>;
  };
  importStores: (snapshot: CameraSnapshot | undefined) => Promise<void>;
}

type HybridViewerStoreSetup = HybridViewerStoreActions &
  Omit<HybridViewerCore, "viewStream"> &
  ReturnType<typeof useHybridViewerBrightness> &
  HybridViewerScene &
  HybridViewerViewport &
  ReturnType<typeof useHybridViewerFilters> &
  HybridViewerHighlight &
  ReturnType<typeof useHybridViewerRuler> &
  HybridViewerCamera &
  HybridViewerZoomBox;

// oxlint-disable max-lines-per-function, max-statements
function setupHybridViewerStore(sceneId: SceneId): HybridViewerStoreSetup {
  const viewerStore = useViewerStore();
  const { genericRenderWindow, status, is_moving, is_picking, remoteRender } =
    useHybridViewerCore(sceneId);
  let imageStyle: CSSStyleDeclaration | undefined = undefined;

  const brightnessStore = useHybridViewerBrightness(sceneId);
  const sceneStore = useHybridViewerScene(sceneId);
  const filtersStore = useHybridViewerFilters(sceneId);
  const highlightStore = useHybridViewerHighlight(sceneId);
  const rulerStore = useHybridViewerRuler(sceneId);
  const cameraStore = useHybridViewerCamera(sceneId);
  const viewportStore = useHybridViewerViewport(sceneId);
  const zoomBoxStore = useHybridViewerZoomBox(sceneId);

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
    // The local camera overwrites the camera options, which a duplicated scene holds before it is shown
    const camera_copy = copiedCamera(sceneId);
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
    const { view_id, content } = await shownScene(sceneId);
    // oxlint-disable-next-line no-unsafe-type-assertion -- trusted @kitware/vtk.js WebSocket client API boundary.
    const clientApi = viewerStore.client as unknown as {
      getImageStream: () => {
        createViewStream: (id: string) => ViewStreamLike;
      };
    };
    const imageStream = clientApi.getImageStream();
    // All the views share one image topic: the view stream only takes the images of the scene's own view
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
    });
    const renderer = genericRenderWindow.value.getRenderer();
    const camera = renderer.getActiveCamera();
    Object.assign(cameraStore.camera_options, getCameraOptions(camera));
    camera.onModified(() => {
      Object.assign(cameraStore.camera_options, getCameraOptions(camera));
    });
    await restoreScene(sceneId, content, camera_copy);
    status.value = Status.CREATED;
  }

  function exportStores(): {
    zScale: number;
    camera_options: CameraOptions | Record<string, unknown>;
  } {
    const renderer = genericRenderWindow.value?.getRenderer();
    const camera = renderer?.getActiveCamera();
    return {
      zScale: sceneStore.zScale.value,
      camera_options: (camera && getCameraOptions(camera)) ?? cameraStore.camera_options,
    };
  }

  async function importStores(snapshot: CameraSnapshot | undefined): Promise<void> {
    await applySnapshot(sceneId, snapshot);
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

// A scene keeps the store definition it was given first
const hybridViewerStoreDefinitions = new Map<SceneId, HybridViewerStoreDefinition>();

// Each scene has its own viewer: its own render window, view and camera
function useHybridViewerStore(sceneId: SceneId): ReturnType<HybridViewerStoreDefinition> {
  let definition = hybridViewerStoreDefinitions.get(sceneId);
  if (!definition) {
    definition = defineStore(`hybridViewer-${sceneId}`, () => setupHybridViewerStore(sceneId));
    hybridViewerStoreDefinitions.set(sceneId, definition);
  }
  return definition();
}

export { useHybridViewerStore };
