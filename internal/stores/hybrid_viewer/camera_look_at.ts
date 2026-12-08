import { type Bounds, computeLookAtCamera } from "./look_at";
import type { CameraOptions, Vector3, vtkCamera, vtkOpenGLRenderWindow } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { Angle } from "@ogw_front/types/geometry";
import type { BlockIds } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { getCameraOptions } from "./camera_animation";
import { toBounds } from "./camera_helpers";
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

// The viewer bounds of blocks are those of their data: stretch them along z like the actors
function blocksSceneBounds(bounds: Bounds, zScale: number): Bounds {
  const zmin = bounds[ZMIN_INDEX] * zScale;
  const zmax = bounds[ZMAX_INDEX] * zScale;
  return [bounds[0], bounds[1], bounds[2], bounds[3], Math.min(zmin, zmax), Math.max(zmin, zmax)];
}

// The scene bounds of an object, or of some of its blocks; undefined when the object is not in the viewer
async function objectBounds(dataId: DataId, blockIds: BlockIds = []): Promise<Bounds | undefined> {
  const { hybridDb, zScale } = useHybridViewerScene();
  const entry = hybridDb[dataId];
  if (!entry) {
    return undefined;
  }
  if (blockIds.length === 0) {
    return entry.actor.getBounds();
  }
  const response = await useViewerStore().request({
    schema: viewer_schemas.opengeodeweb_viewer.model.get_blocks_bounds,
    params: { id: dataId, block_ids: blockIds },
  });
  return blocksSceneBounds(toBounds(response.bounds), zScale.value);
}

// The width of the render window divided by its height
function viewAspect(): number {
  const { genericRenderWindow } = useHybridViewerCore();
  // oxlint-disable-next-line no-unsafe-assignment -- vtk.js has no types for getApiSpecificRenderWindow(); narrowed below.
  const apiSpecificRenderWindow =
    requireRenderWindow(genericRenderWindow).getApiSpecificRenderWindow();
  // oxlint-disable-next-line no-unsafe-type-assertion -- trusted vtk.js OpenGL render window API boundary.
  const renderWindow = apiSpecificRenderWindow as unknown as vtkOpenGLRenderWindow;
  const [width, height] = renderWindow.getSize();
  return Math.max(width, 1) / Math.max(height, 1);
}

function boundsCenter(bounds: Bounds): Vector3 {
  return [(bounds[0] + bounds[1]) / 2, (bounds[2] + bounds[3]) / 2, (bounds[4] + bounds[5]) / 2];
}

function activeCamera(): vtkCamera {
  const { genericRenderWindow } = useHybridViewerCore();
  return requireRenderWindow(genericRenderWindow).getRenderer().getActiveCamera();
}

async function fitBoundsOf(options: LookAtOptions): Promise<Bounds | undefined> {
  if (options.dataId === undefined) {
    return undefined;
  }
  const bounds = await objectBounds(options.dataId, options.blockIds);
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
async function lookAtTarget(options: LookAtOptions, setCamera: SetCamera): Promise<void> {
  const scale = useHybridViewerScene().zScale.value;
  const fitBounds = await fitBoundsOf(options);
  const { direction, viewUp } = options;
  const current = getCameraOptions(activeCamera());
  setCamera(
    computeLookAtCamera(current, {
      focalPoint: sceneFocalPoint(options.center, fitBounds, scale),
      // A normal, so it scales by the inverse of the z scale
      direction: [direction[0], direction[1], direction[2] / scale],
      viewUp: viewUp && [viewUp[0], viewUp[1], viewUp[2] * scale],
      fitBounds,
      aspect: viewAspect(),
      viewAngle: options.viewAngle,
    }),
  );
}

// Looks at the focal point from the other side, keeping the distance and the view up
function flipCameraView(setCamera: SetCamera): void {
  const camera = activeCamera();
  const current = getCameraOptions(camera);
  setCamera(
    computeLookAtCamera(current, {
      focalPoint: current.focal_point,
      direction: camera.getDirectionOfProjection(),
      viewUp: current.view_up,
      aspect: viewAspect(),
    }),
  );
}

export { flipCameraView, lookAtTarget, objectBounds };
export type { LookAtOptions };
