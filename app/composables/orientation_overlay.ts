import type { ComputedRef, Ref } from "vue";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { SceneOrientationWidget } from "@ogw_internal/stores/data_style/types";
import { consola } from "consola";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Marker value hiding the VTK orientation marker of the viewer
const NO_VIEWER_MARKER = "none";

type ViewerOrientationMarker = SceneOrientationWidget | typeof NO_VIEWER_MARKER;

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
function viewerOrientationMarker(marker: SceneOrientationWidget): ViewerOrientationMarker {
  return isOrientationOverlayEnabled() ? NO_VIEWER_MARKER : marker;
}

interface HideViewerMarkerRequest {
  schema: typeof viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;
  params: { scene_id: SceneId; marker: typeof NO_VIEWER_MARKER };
}

// Request hiding the VTK marker of a scene, undefined when the app keeps it
function hideViewerMarkerRequest(sceneId: SceneId): HideViewerMarkerRequest | undefined {
  if (!isOrientationOverlayEnabled()) {
    return undefined;
  }
  return {
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget,
    params: { scene_id: sceneId, marker: NO_VIEWER_MARKER },
  };
}

// To call after each viewer reset, which brings the VTK axes back
async function hideViewerMarker(
  sceneId: SceneId,
  request: (args: HideViewerMarkerRequest) => Promise<unknown>,
): Promise<void> {
  const hideMarker = hideViewerMarkerRequest(sceneId);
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
  params: { scene_id: SceneId; visibility: boolean };
}

// Whether the orientation marker of each scene shows. A viewer reset shows it again
const orientationMarkersHidden = ref<Record<SceneId, boolean>>({});

function useOrientationMarkerVisible(sceneId: SceneId): Readonly<Ref<boolean>> {
  return computed(() => orientationMarkersHidden.value[sceneId] !== true);
}

// A closed scene keeps no state
function forgetOrientationMarker(sceneId: SceneId): void {
  Reflect.deleteProperty(orientationMarkersHidden.value, sceneId);
}

// The viewer keeps the visibility for its own marker (scene screenshots), the overlay follows it
async function setOrientationMarkerVisibility(
  sceneId: SceneId,
  visibility: boolean,
  request: (args: AxesVisibilityRequest) => Promise<unknown>,
): Promise<void> {
  await request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.axes,
    params: { scene_id: sceneId, visibility },
  });
  orientationMarkersHidden.value[sceneId] = !visibility;
}

// To call after each viewer reset, which shows the VTK marker again
function resetOrientationMarkerVisibility(sceneId: SceneId): void {
  orientationMarkersHidden.value[sceneId] = false;
}

interface ViewerMarkerRequest {
  schema: typeof viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget;
  params: { scene_id: SceneId; marker: ViewerOrientationMarker };
}

// The viewer renders the scene screenshots, without the front overlay: with the overlay on, the VTK marker of the
// User's choice is drawn for the time of the capture, then hidden again (also when the capture fails)
async function withViewerMarker<Result>(
  sceneId: SceneId,
  marker: SceneOrientationWidget,
  request: (args: ViewerMarkerRequest) => Promise<unknown>,
  capture: () => Promise<Result>,
): Promise<Result> {
  if (!isOrientationOverlayEnabled()) {
    return capture();
  }
  await request({
    schema: viewer_schemas.opengeodeweb_viewer.viewer.set_orientation_widget,
    params: { scene_id: sceneId, marker },
  });
  try {
    return await capture();
  } finally {
    await hideViewerMarker(sceneId, request);
  }
}

export {
  NO_VIEWER_MARKER,
  forgetOrientationMarker,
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
