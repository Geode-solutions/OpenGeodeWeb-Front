import { centerCameraOnPosition, useHybridViewerCamera } from "./camera";
import type { Pixels } from "@ogw_front/types/ui";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import { Status } from "@ogw_front/utils/status";
import type { ViewStreamLike } from "./vtk_types";
import { WHEEL_TIME_OUT_MS } from "./constants";
import { useHybridViewerCore } from "./core";
import { useHybridViewerHighlight } from "./highlight";
import { useViewerStore } from "@ogw_front/stores/viewer";

type ContainerRef = Ref<{ $el: HTMLElement } | undefined>;

interface HybridViewerViewport {
  setContainer: (container: ContainerRef | undefined) => void;
  resize: (width: Pixels, height: Pixels) => Promise<void>;
  viewStream: Ref<ViewStreamLike | undefined>;
}

// Resizes the scene's own view only: its local canvas, its view stream and its remote render
async function resizeView(sceneId: SceneId, width: Pixels, height: Pixels): Promise<void> {
  const { genericRenderWindow, remoteRender, status, viewStream } = useHybridViewerCore(sceneId);
  const viewerStore = useViewerStore();
  if (viewerStore.status !== Status.CONNECTED || status.value !== Status.CREATED) {
    return;
  }
  const renderWindow = genericRenderWindow.value;
  if (!renderWindow) {
    return;
  }
  // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
  const webGLRenderWindow = renderWindow.getApiSpecificRenderWindow();
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
  const openGLRenderWindow = webGLRenderWindow as unknown as {
    getCanvas: () => HTMLCanvasElement;
    setSize: (width: number, height: number) => void;
  };
  const canvas = openGLRenderWindow.getCanvas();
  canvas.width = width;
  canvas.height = height;
  await nextTick();
  openGLRenderWindow.setSize(width, height);
  if (viewStream.value) {
    // The server render window is resized before the scene is rendered again
    await viewStream.value.setSize(width, height);
  }
  // Size of the server render window, used as the default screenshot size
  viewerStore.set_view_size(sceneId, Math.round(width), Math.round(height));
  renderWindow.getRenderWindow().render();
  await remoteRender();
}

async function performClickPicking(
  sceneId: SceneId,
  event: MouseEvent,
  containerElement: HTMLElement,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(sceneId);
  const { syncRemoteCamera } = useHybridViewerCamera(sceneId);
  const viewerStore = useViewerStore();
  const rect = containerElement.getBoundingClientRect();
  const pickedPos = await viewerStore.pick_world_position(
    sceneId,
    event.clientX - rect.left,
    rect.height - (event.clientY - rect.top),
  );
  if (!genericRenderWindow.value || !pickedPos.some((val) => val !== 0)) {
    return;
  }
  const renderer = genericRenderWindow.value.getRenderer();
  const camera = renderer.getActiveCamera();
  centerCameraOnPosition(camera, pickedPos);
  genericRenderWindow.value.getRenderWindow().render();
  syncRemoteCamera();
}

function attachContainer(sceneId: SceneId, container: ContainerRef | undefined): void {
  if (!container || !container.value) {
    return;
  }
  const containerElement = container.value.$el;
  const { genericRenderWindow, is_picking, is_moving } = useHybridViewerCore(sceneId);
  const { syncRemoteCamera } = useHybridViewerCamera(sceneId);
  const { hoverHighlight } = useHybridViewerHighlight(sceneId);
  if (!genericRenderWindow.value) {
    return;
  }
  genericRenderWindow.value.setContainer(containerElement);
  // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
  const webGLRenderWindow = genericRenderWindow.value.getApiSpecificRenderWindow();
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
  const openGLRenderWindow = webGLRenderWindow as unknown as {
    setUseBackgroundImage: (value: boolean) => void;
    getReferenceByName: (name: string) => { style: CSSStyleDeclaration } | undefined;
  };
  openGLRenderWindow.setUseBackgroundImage(true);
  const imageStyle = openGLRenderWindow.getReferenceByName("bgImage")?.style;
  Object.assign(imageStyle ?? {}, {
    transition: "opacity 0.1s ease-in",
    zIndex: 1,
  });
  void resizeView(sceneId, containerElement.offsetWidth, containerElement.offsetHeight);
  let has_dragged = false;
  useMousePressed({
    target: containerElement,
    onPressed: (event: MouseEvent | TouchEvent | DragEvent) => {
      if (!(event instanceof MouseEvent)) {
        return;
      }
      if (event.button !== 0 && event.button !== 1) {
        return;
      }
      if (event.button === 0 && is_picking.value) {
        void performClickPicking(sceneId, event, containerElement);
        is_picking.value = false;
        return;
      }
      is_moving.value = true;
      has_dragged = false;
      event.stopPropagation();
    },
    onReleased: () => {
      is_moving.value = false;
      if (has_dragged && genericRenderWindow.value) {
        const renderer = genericRenderWindow.value.getRenderer();
        renderer.resetCameraClippingRange();
        syncRemoteCamera();
      }
      has_dragged = false;
    },
  });
  useEventListener(containerElement, "mousemove", (event: MouseEvent) => {
    if (is_moving.value) {
      has_dragged = true;
      if (imageStyle) {
        imageStyle.opacity = "0";
      }
    }
    void (async (): Promise<void> => {
      try {
        await hoverHighlight(event);
      } catch {
        // Ignore hover highlight failures
      }
    })();
  });
  let wheelEventEndTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
  useEventListener(containerElement, "wheel", () => {
    is_moving.value = true;
    if (imageStyle) {
      imageStyle.opacity = "0";
    }
    clearTimeout(wheelEventEndTimeout);
    wheelEventEndTimeout = setTimeout(() => {
      is_moving.value = false;
      if (!genericRenderWindow.value) {
        return;
      }
      const renderer = genericRenderWindow.value.getRenderer();
      renderer.resetCameraClippingRange();
      syncRemoteCamera();
    }, WHEEL_TIME_OUT_MS);
  });
}
function useHybridViewerViewport(sceneId: SceneId): HybridViewerViewport {
  const { viewStream } = useHybridViewerCore(sceneId);

  function setContainer(container: ContainerRef | undefined): void {
    attachContainer(sceneId, container);
  }

  async function resize(width: number, height: number): Promise<void> {
    await resizeView(sceneId, width, height);
  }

  return {
    setContainer,
    resize,
    viewStream,
  };
}
export { performClickPicking, useHybridViewerViewport };
export type { HybridViewerViewport };
export type { ViewStreamLike } from "./vtk_types";
