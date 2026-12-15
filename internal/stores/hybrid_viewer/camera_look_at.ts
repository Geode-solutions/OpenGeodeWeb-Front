import { type Bounds, computeLookAtCamera } from "./look_at";
import type { CameraOptions, Vector3, vtkCamera } from "./vtk_types";
import { requireOpenGLRenderWindow, requireRenderWindow, useHybridViewerCore } from "./core";
import type { Angle } from "@ogw_front/types/geometry";
import type { BlockIds } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { entrySceneBounds } from "./parts";
import { getCameraOptions } from "./camera_animation";
import { toBounds } from "./camera_helpers";
import { useHybridDb } from "./hybrid_db";
import { useHybridViewerScene } from "./scene";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

const ZMIN_INDEX = 4;
const ZMAX_INDEX = 5;

// What to look at, in data coordinates: the scene stretches z by the z scale
interface LookAtOptions {
  // Defaults to the center of the object bounds
  center?: Vector3;
  // Points from the center toward the camera
  direction: Vector3;
  viewUp?: Vector3;
  // When given, the camera distance fits the object, or its blocks
  dataId?: DataId;
  blockIds?: BlockIds;
  viewAngle?: Angle;
}

type SetCamera = (target: CameraOptions) => void;

// The viewer gives the bounds of blocks with its filters (explode, clipping...), without its z scale: stretch them along z like the actors
function blocksSceneBounds(bounds: Bounds, zScale: number): Bounds {
  const zmin = bounds[ZMIN_INDEX] * zScale;
  const zmax = bounds[ZMAX_INDEX] * zScale;
  return [bounds[0], bounds[1], bounds[2], bounds[3], Math.min(zmin, zmax), Math.max(zmin, zmax)];
}

// The scene bounds of an object, or of some of its blocks; undefined when the object is not in the viewer
async function objectBounds(
  viewerId: ViewerId,
  dataId: DataId,
  blockIds: BlockIds = [],
): Promise<Bounds | undefined> {
  const entry = useHybridDb(viewerId)[dataId];
  if (!entry) {
    return undefined;
  }
  if (blockIds.length === 0) {
    return entrySceneBounds(entry);
  }
  const response = await useViewerStore().request({
    schema: viewer_schemas.opengeodeweb_viewer.model.get_blocks_bounds,
    params: { viewer_id: viewerId, id: dataId, block_ids: blockIds },
  });
  return blocksSceneBounds(toBounds(response.bounds), useHybridViewerScene(viewerId).zScale.value);
}

// The width of the render window divided by its height
function viewAspect(viewerId: ViewerId): number {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const [width, height] = requireOpenGLRenderWindow(genericRenderWindow).getSize();
  return Math.max(width, 1) / Math.max(height, 1);
}

function boundsCenter(bounds: Bounds): Vector3 {
  return [(bounds[0] + bounds[1]) / 2, (bounds[2] + bounds[3]) / 2, (bounds[4] + bounds[5]) / 2];
}

function activeCamera(viewerId: ViewerId): vtkCamera {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  return requireRenderWindow(genericRenderWindow).getRenderer().getActiveCamera();
}

async function fitBoundsOf(
  viewerId: ViewerId,
  options: LookAtOptions,
): Promise<Bounds | undefined> {
  if (options.dataId === undefined) {
    return undefined;
  }
  const bounds = await objectBounds(viewerId, options.dataId, options.blockIds);
  if (!bounds) {
    throw new Error(`No object ${options.dataId} in the viewer`);
  }
  return bounds;
}

// The point to look at in the scene: the center given in data coordinates, else the center of the bounds
function sceneFocalPoint(
  center: Vector3 | undefined,
  fitBounds: Bounds | undefined,
  scale: number,
): Vector3 {
  if (center) {
    return [center[0], center[1], center[2] * scale];
  }
  if (!fitBounds) {
    throw new Error("lookAt needs a center or a dataId");
  }
  return boundsCenter(fitBounds);
}

// Frames the center, or the object, from the direction given in data coordinates
async function lookAtTarget(
  viewerId: ViewerId,
  options: LookAtOptions,
  setCamera: SetCamera,
): Promise<void> {
  const scale = useHybridViewerScene(viewerId).zScale.value;
  const fitBounds = await fitBoundsOf(viewerId, options);
  const { direction, viewUp } = options;
  const current = getCameraOptions(activeCamera(viewerId));
  setCamera(
    computeLookAtCamera(current, {
      focalPoint: sceneFocalPoint(options.center, fitBounds, scale),
      // A normal, so it scales by the inverse of the z scale
      direction: [direction[0], direction[1], direction[2] / scale],
      viewUp: viewUp && [viewUp[0], viewUp[1], viewUp[2] * scale],
      fitBounds,
      aspect: viewAspect(viewerId),
      viewAngle: options.viewAngle,
    }),
  );
}

// Looks at the focal point from the other side, keeping the distance and the view up
function flipCameraView(viewerId: ViewerId, setCamera: SetCamera): void {
  const camera = activeCamera(viewerId);
  const current = getCameraOptions(camera);
  setCamera(
    computeLookAtCamera(current, {
      focalPoint: current.focal_point,
      direction: camera.getDirectionOfProjection(),
      viewUp: current.view_up,
      aspect: viewAspect(viewerId),
    }),
  );
}

export { flipCameraView, lookAtTarget, objectBounds };
export type { LookAtOptions };
