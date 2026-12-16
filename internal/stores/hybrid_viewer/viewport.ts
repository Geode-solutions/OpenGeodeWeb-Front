import { type HybridViewerPreparing, useHybridViewerPreparing } from "./preparing";
import { centerCameraOnPosition, useHybridViewerCamera } from "./camera";
import { released, useHybridViewerCore } from "./core";
import type { Pixels } from "@ogw_front/types/ui";
import { Status } from "@ogw_front/utils/status";
import type { ViewStreamLike } from "./vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { vtkGenericRenderWindow as VtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";
import { WHEEL_TIME_OUT_MS } from "./constants";
import { useContainerScope } from "./container_scope";
import { useHybridViewerHighlight } from "./highlight";
import { useViewerStore } from "@ogw_front/stores/viewer";

type ContainerRef = Ref<{ $el: HTMLElement } | undefined>;

// The view is hidden while it is prepared, see HybridViewerPreparing
interface HybridViewerViewport extends HybridViewerPreparing {
  setContainer: (container: ContainerRef | undefined) => void;
  resize: (width: Pixels, height: Pixels) => Promise<void>;
  viewStream: Ref<ViewStreamLike | undefined>;
}

interface OpenGLRenderWindow {
  getCanvas: () => HTMLCanvasElement;
  setSize: (width: number, height: number) => void;
}

// Sizes the canvas of the local render window, returned to size the window itself after the next tick
function sizeCanvas(
  renderWindow: VtkGenericRenderWindow,
  width: Pixels,
  height: Pixels,
): OpenGLRenderWindow {
  // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
  const webGLRenderWindow = renderWindow.getApiSpecificRenderWindow();
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
  const openGLRenderWindow = webGLRenderWindow as unknown as OpenGLRenderWindow;
  const canvas = openGLRenderWindow.getCanvas();
  canvas.width = width;
  canvas.height = height;
  return openGLRenderWindow;
}

// Resizes the viewer's own view only: its local canvas, its view stream and its remote render
async function resizeView(viewerId: ViewerId, width: Pixels, height: Pixels): Promise<void> {
  const { genericRenderWindow, remoteRender, status, viewStream } = useHybridViewerCore(viewerId);
  const viewerStore = useViewerStore();
  if (viewerStore.status !== Status.CONNECTED || status.value !== Status.CREATED) {
    return;
  }
  const renderWindow = genericRenderWindow.value;
  if (!renderWindow) {
    return;
  }
  const openGLRenderWindow = sizeCanvas(renderWindow, width, height);
  await nextTick();
  if (released(genericRenderWindow, renderWindow)) {
    return;
  }
  openGLRenderWindow.setSize(width, height);
  if (viewStream.value) {
    // The server render window is resized before the viewer is rendered again
    await viewStream.value.setSize(width, height);
    if (released(genericRenderWindow, renderWindow)) {
      return;
    }
  }
  // Size of the server render window, used as the default screenshot size
  viewerStore.set_view_size(viewerId, Math.round(width), Math.round(height));
  renderWindow.getRenderWindow().render();
  useHybridViewerPreparing(viewerId).resizing(width, height);
  await remoteRender();
}

async function performClickPicking(
  viewerId: ViewerId,
  event: MouseEvent,
  containerElement: HTMLElement,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const { syncRemoteCamera } = useHybridViewerCamera(viewerId);
  const viewerStore = useViewerStore();
  const rect = containerElement.getBoundingClientRect();
  const pickedPos = await viewerStore.pick_world_position(
    viewerId,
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

function attachContainer(viewerId: ViewerId, container: ContainerRef | undefined): void {
  if (!container || !container.value) {
    return;
  }
  const containerElement = container.value.$el;
  const { genericRenderWindow, is_picking, is_moving } = useHybridViewerCore(viewerId);
  const { syncRemoteCamera } = useHybridViewerCamera(viewerId);
  const { hoverHighlight } = useHybridViewerHighlight(viewerId);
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
  void resizeView(viewerId, containerElement.offsetWidth, containerElement.offsetHeight);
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
        void performClickPicking(viewerId, event, containerElement);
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

function useHybridViewerViewport(viewerId: ViewerId): HybridViewerViewport {
  const { genericRenderWindow, viewStream } = useHybridViewerCore(viewerId);
  const containerScope = useContainerScope(viewerId);

  // A viewer closed while it was created has no render window left to show or to resize
  function setContainer(container: ContainerRef | undefined): void {
    if (genericRenderWindow.value) {
      containerScope.restart().run(() => {
        attachContainer(viewerId, container);
      });
    }
  }

  async function resize(width: number, height: number): Promise<void> {
    if (!genericRenderWindow.value) {
      return;
    }
    await resizeView(viewerId, width, height);
  }

  return {
    setContainer,
    resize,
    viewStream,
    ...useHybridViewerPreparing(viewerId),
  };
}
export { performClickPicking, useHybridViewerViewport };
export type { HybridViewerViewport };
export type { ViewStreamLike } from "./vtk_types";
