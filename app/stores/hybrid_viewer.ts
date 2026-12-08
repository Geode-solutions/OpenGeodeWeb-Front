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
  useHybridViewerScene,
} from "@ogw_internal/stores/hybrid_viewer/scene";
import {
  type HybridViewerViewport,
  useHybridViewerViewport,
} from "@ogw_internal/stores/hybrid_viewer/viewport";
import {
  type HybridViewerZoomBox,
  useHybridViewerZoomBox,
} from "@ogw_internal/stores/hybrid_viewer/zoom_box";
import { defineViewerStore } from "@ogw_internal/stores/viewers/viewer_scope";

import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { initViewer } from "@ogw_internal/stores/hybrid_viewer/init";
import { useHybridViewerBrightness } from "@ogw_internal/stores/hybrid_viewer/brightness";
import { useHybridViewerRuler } from "@ogw_internal/stores/hybrid_viewer/ruler";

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
  const { genericRenderWindow, status, is_moving, is_picking, remoteRender } =
    useHybridViewerCore(viewerId);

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
    await initViewer(viewerId, {
      latestImage: brightnessStore.latestImage,
      viewport: viewportStore,
    });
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

// Each viewer has its own viewer: its own render window, view and camera
const { use: useHybridViewerStore } = defineViewerStore("hybridViewer", setupHybridViewerStore);

export { useHybridViewerStore };
