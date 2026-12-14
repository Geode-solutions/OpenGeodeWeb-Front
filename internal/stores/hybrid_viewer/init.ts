import {
  copiedCamera,
  restoreViewer,
  shownViewer,
} from "@ogw_internal/stores/hybrid_viewer/restore";
import type { DrawableImage } from "@ogw_internal/stores/hybrid_viewer/brightness";
import type { HybridViewerViewport } from "@ogw_internal/stores/hybrid_viewer/viewport";
import { Status } from "@ogw_front/utils/status";
import type { ViewStreamLike } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { createLocalRenderWindow } from "@ogw_internal/stores/hybrid_viewer/scene";
import { isViewerScopeAlive } from "@ogw_internal/stores/viewers/viewer_scope";
import { skipStillFrames } from "@ogw_internal/stores/hybrid_viewer/still_frames";
import { trackLocalCamera } from "@ogw_internal/stores/hybrid_viewer/camera_follow";
import { useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { useViewerStore } from "@ogw_front/stores/viewer";

type LatestImageHolder = Ref<DrawableImage | undefined>;

interface BackgroundRenderWindow {
  getReferenceByName: (name: string) => { style: CSSStyleDeclaration };
  setBackgroundImage: (image: unknown) => void;
}

// The local render window shows the images of the viewer's view as its background, fading them in
function backgroundRenderWindow(viewerId: ViewerId): {
  webGLRenderWindow: BackgroundRenderWindow;
  imageStyle: CSSStyleDeclaration;
} {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  genericRenderWindow.value = createLocalRenderWindow();
  const webGLRenderWindow =
    // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
    genericRenderWindow.value.getApiSpecificRenderWindow() as unknown as BackgroundRenderWindow;
  const imageStyle = webGLRenderWindow.getReferenceByName("bgImage").style;
  Object.assign(imageStyle, {
    transition: "opacity 0.1s ease-in",
    zIndex: 1,
  });
  return { webGLRenderWindow, imageStyle };
}

// All the views share one image topic: the view stream only takes the images of the viewer's own view
function openViewStream(
  viewerId: ViewerId,
  viewId: string,
  background: ReturnType<typeof backgroundRenderWindow>,
  { latestImage, viewport }: { latestImage: LatestImageHolder; viewport: HybridViewerViewport },
): void {
  const viewerStore = useViewerStore();
  const { is_moving } = useHybridViewerCore(viewerId);
  const { webGLRenderWindow, imageStyle } = background;
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted @kitware/vtk.js WebSocket client API boundary.
  const clientApi = viewerStore.client as unknown as {
    getImageStream: () => {
      createViewStream: (id: string) => ViewStreamLike;
    };
  };
  viewport.viewStream.value = clientApi.getImageStream().createViewStream(viewId);
  viewport.viewStream.value?.onImageReady((event: { image: unknown }) => {
    if (is_moving.value) {
      return;
    }
    // oxlint-disable no-unsafe-type-assertion -- image payload shape is guaranteed by the viewer's onImageReady contract.
    const image = event.image as DrawableImage | undefined;
    // oxlint-enable no-unsafe-type-assertion
    latestImage.value = image;
    webGLRenderWindow.setBackgroundImage(event.image);
    imageStyle.opacity = "1";
    if (image) {
      viewport.imageReceived(image.width, image.height);
    }
  });
}

// The camera options follow the local camera, and a held button redraws only when the camera moves
function followLocalCamera(viewerId: ViewerId): void {
  const renderWindow = useHybridViewerCore(viewerId).genericRenderWindow.value;
  if (!renderWindow) {
    return;
  }
  skipStillFrames(renderWindow.getInteractor(), renderWindow.getRenderer());
  trackLocalCamera(viewerId, renderWindow.getRenderer().getActiveCamera());
}

// Creates the local render window of a viewer, its view stream, then restores its data and camera
async function initViewer(
  viewerId: ViewerId,
  slices: { latestImage: LatestImageHolder; viewport: HybridViewerViewport },
): Promise<void> {
  const { status } = useHybridViewerCore(viewerId);
  if (status.value !== Status.NOT_CREATED) {
    return;
  }
  status.value = Status.CREATING;
  // The local camera overwrites the camera options, which a duplicated viewer holds before it is shown
  const camera_copy = copiedCamera(viewerId);
  const background = backgroundRenderWindow(viewerId);
  await useViewerStore().ws_connect();
  // The viewer may be closed while the awaits below run: its view must not be created for a viewer that is gone
  if (!isViewerScopeAlive(viewerId)) {
    return;
  }
  const { view_id, content } = shownViewer(viewerId);
  openViewStream(viewerId, view_id, background, slices);
  followLocalCamera(viewerId);
  await slices.viewport.prepareWhile(async () => {
    await restoreViewer(viewerId, content, camera_copy);
  });
  // The scope disposal that already ran could not delete a stream created after it
  if (!isViewerScopeAlive(viewerId)) {
    slices.viewport.viewStream.value?.delete();
    slices.viewport.viewStream.value = undefined;
    return;
  }
  status.value = Status.CREATED;
}

export { initViewer };
