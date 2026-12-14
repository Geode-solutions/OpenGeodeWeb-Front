import { type ComputedRef, type Ref, onScopeDispose } from "vue";
import { isViewerScopeAlive, runInViewerScope } from "@ogw_internal/stores/viewers/viewer_scope";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { ViewerOrientationWidget } from "@ogw_internal/stores/data_style/remote/types";
import { consola } from "consola";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Marker value hiding the VTK orientation marker of the viewer
const NO_VIEWER_MARKER = "none";

type ViewerOrientationMarker = ViewerOrientationWidget | typeof NO_VIEWER_MARKER;

// Apps opt in with `ogwFront.orientationOverlay` in their app.config.ts: the front then draws the
// Orientation marker (Viewer/OrientationOverlay.vue) and the viewer draws none.
function readOrientationOverlay(appConfig: ReturnType<typeof useAppConfig>): boolean {
  // The resolved type holds the layer's literal default (false): widen it to the config input type
  const ogwFront: { orientationOverlay?: boolean } | undefined = appConfig.ogwFront;
  return ogwFront?.orientationOverlay === true;
}

function isOrientationOverlayEnabled(): boolean {
  return readOrientationOverlay(useAppConfig());
}

function useOrientationOverlay(): ComputedRef<boolean> {
  const appConfig = useAppConfig();
  return computed(() => readOrientationOverlay(appConfig));
}

// Marker sent to the viewer for the scene style choice: the scene style keeps the user's choice
function viewerOrientationMarker(marker: ViewerOrientationWidget): ViewerOrientationMarker {
  return isOrientationOverlayEnabled() ? NO_VIEWER_MARKER : marker;
}

interface HideViewerMarkerRequest {
  schema: typeof viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;
  params: { viewer_id: ViewerId; marker: typeof NO_VIEWER_MARKER };
}

// Request hiding the VTK marker of a viewer, undefined when the app keeps it
function hideViewerMarkerRequest(viewerId: ViewerId): HideViewerMarkerRequest | undefined {
  if (!isOrientationOverlayEnabled()) {
    return undefined;
  }
  return {
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget,
    params: { viewer_id: viewerId, marker: NO_VIEWER_MARKER },
  };
}

// To call after each viewer reset, which brings the VTK axes back
async function hideViewerMarker(
  viewerId: ViewerId,
  request: (args: HideViewerMarkerRequest) => Promise<unknown>,
): Promise<void> {
  const hideMarker = hideViewerMarkerRequest(viewerId);
  if (!hideMarker) {
    return;
  }
  try {
    await request(hideMarker);
  } catch (error) {
    // A viewer without the "none" marker keeps drawing its own: not a reason to fail the reset, but both markers
    // Then show, so it is reported
    consola.warn("[OrientationOverlay] The viewer kept its orientation marker:", error);
  }
}

interface AxesVisibilityRequest {
  schema: typeof viewer_schemas.opengeodeweb_viewer.viewer.axes;
  params: { viewer_id: ViewerId; visibility: boolean };
}

// Whether the orientation marker of each viewer shows. A viewer reset shows it again
const orientationMarkersHidden = ref<Record<ViewerId, boolean>>({});

function useOrientationMarkerVisible(viewerId: ViewerId): Readonly<Ref<boolean>> {
  return computed(() => orientationMarkersHidden.value[viewerId] !== true);
}

// A closed viewer keeps no state: the viewer scope that is disposed with it clears it, once it holds a state
function forgetOnViewerDispose(viewerId: ViewerId): void {
  runInViewerScope(viewerId, "orientationMarker", () => {
    onScopeDispose(() => {
      Reflect.deleteProperty(orientationMarkersHidden.value, viewerId);
    });
    return true;
  });
}

// The viewer keeps the visibility for its own marker (scene screenshots), the overlay follows it
async function setOrientationMarkerVisibility(
  viewerId: ViewerId,
  visibility: boolean,
  request: (args: AxesVisibilityRequest) => Promise<unknown>,
): Promise<void> {
  const wasAlive = isViewerScopeAlive(viewerId);
  await request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.axes,
    params: { viewer_id: viewerId, visibility },
  });
  // A viewer closed meanwhile keeps no state: a new scope of it would never be disposed
  if (wasAlive && !isViewerScopeAlive(viewerId)) {
    return;
  }
  forgetOnViewerDispose(viewerId);
  orientationMarkersHidden.value[viewerId] = !visibility;
}

// To call after each viewer reset, which shows the VTK marker again
function resetOrientationMarkerVisibility(viewerId: ViewerId): void {
  forgetOnViewerDispose(viewerId);
  orientationMarkersHidden.value[viewerId] = false;
}

interface ViewerMarkerRequest {
  schema: typeof viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;
  params: { viewer_id: ViewerId; marker: ViewerOrientationMarker };
}

// The viewer renders the scene screenshots, without the front overlay: with the overlay on, the VTK marker of the
// User's choice is drawn for the time of the capture, then hidden again (also when the capture fails)
async function withViewerMarker<Result>(
  viewerId: ViewerId,
  marker: ViewerOrientationWidget,
  request: (args: ViewerMarkerRequest) => Promise<unknown>,
  capture: () => Promise<Result>,
): Promise<Result> {
  if (!isOrientationOverlayEnabled()) {
    return capture();
  }
  await request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget,
    params: { viewer_id: viewerId, marker },
  });
  try {
    return await capture();
  } finally {
    await hideViewerMarker(viewerId, request);
  }
}

export {
  NO_VIEWER_MARKER,
  hideViewerMarker,
  hideViewerMarkerRequest,
  isOrientationOverlayEnabled,
  resetOrientationMarkerVisibility,
  setOrientationMarkerVisibility,
  useOrientationMarkerVisible,
  useOrientationOverlay,
  viewerOrientationMarker,
  withViewerMarker,
};
export type { ViewerOrientationMarker };
