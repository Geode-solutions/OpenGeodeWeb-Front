import type { HybridDb, HybridDbEntry } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { Bounds } from "@kitware/vtk.js/types";
import type { Coordinates } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataIdentified } from "@ogw_front/types/identifiers";
import type { vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";

// Each box is the bounds of one data, all its parts together
function computeSceneBounds(boxes: readonly Bounds[]): Bounds {
  let bounds: Bounds = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const boundsOfActor of boxes) {
    bounds = [
      Math.min(bounds[0], boundsOfActor[0]),
      Math.max(bounds[1], boundsOfActor[1]),
      Math.min(bounds[2], boundsOfActor[2]),
      Math.max(bounds[3], boundsOfActor[3]),
      Math.min(bounds[4], boundsOfActor[4]),
      Math.max(bounds[5], boundsOfActor[5]),
    ];
  }
  return bounds;
}

interface SceneBoundsInfo {
  readonly center: Readonly<Coordinates>;
  readonly cubicBounds: readonly number[];
}

function computeSceneBoundsInfo(boxes: readonly Bounds[]): SceneBoundsInfo {
  if (boxes.length === 0) {
    return { center: [0, 0, 0], cubicBounds: [-1, 1, -1, 1, -1, 1] };
  }
  const [xmin, xmax, ymin, ymax, zmin, zmax] = computeSceneBounds(boxes);
  const center = [
    Number(((xmin + xmax) / 2).toFixed(4)),
    Number(((ymin + ymax) / 2).toFixed(4)),
    Number(((zmin + zmax) / 2).toFixed(4)),
  ];

  const maxActorExtent = Math.max(
    ...boxes.map((bounds: Readonly<Bounds>) =>
      Math.max(bounds[1] - bounds[0], bounds[3] - bounds[2], bounds[5] - bounds[4]),
    ),
  );
  const halfExtent = maxActorExtent / 2;
  const [centerX = 0, centerY = 0, centerZ = 0] = center;
  const cubicBounds = [
    centerX - halfExtent,
    centerX + halfExtent,
    centerY - halfExtent,
    centerY + halfExtent,
    centerZ - halfExtent,
    centerZ + halfExtent,
  ];
  return { center, cubicBounds };
}

interface MainCameraOptions {
  readonly focal_point?: readonly number[];
  readonly position?: Readonly<Coordinates>;
  readonly view_up?: readonly number[];
}

function resolveActiveEntries(
  targetAllVisible: boolean,
  allItems: readonly Readonly<DataIdentified>[],
  selectedDatasetIds: readonly DataId[],
  hybridDb: Readonly<HybridDb>,
): HybridDbEntry[] {
  let targetIds: readonly DataId[] = selectedDatasetIds;
  if (targetAllVisible) {
    targetIds = allItems.map((item: Readonly<DataIdentified>) => item.data_id);
  }
  const targeted = targetIds
    .map((dataId) => hybridDb[dataId])
    .filter((entry): entry is HybridDbEntry => entry !== undefined);
  if (targeted.length > 0) {
    return targeted;
  }
  return Object.values(hybridDb).filter((entry): entry is HybridDbEntry => entry !== undefined);
}

function computeNormalizedViewDirection(
  focalPoint: readonly number[],
  position: Readonly<Coordinates>,
): readonly number[] | undefined {
  const dir = [
    (position[0] ?? 0) - (focalPoint[0] ?? 0),
    (position[1] ?? 0) - (focalPoint[1] ?? 0),
    (position[2] ?? 0) - (focalPoint[2] ?? 0),
  ];
  const dirLen = Math.hypot(...dir);
  if (dirLen === 0) {
    return undefined;
  }
  return dir.map((component) => component / dirLen);
}

// Aligns the local clipping-plane preview camera onto the same viewing direction as the
// Main viewer camera, re-centered on the clipped scene's bounds.
function alignCameraToMainCamera(
  camera: vtkCamera,
  mainCam: MainCameraOptions,
  center: Readonly<Coordinates>,
): void {
  if (!mainCam.focal_point || !mainCam.position) {
    return;
  }
  const normDir = computeNormalizedViewDirection(mainCam.focal_point, mainCam.position);
  if (!normDir) {
    return;
  }
  const distance = camera.getDistance();
  camera.setFocalPoint(center[0] ?? 0, center[1] ?? 0, center[2] ?? 0);
  camera.setPosition(
    (center[0] ?? 0) + (normDir[0] ?? 0) * distance,
    (center[1] ?? 0) + (normDir[1] ?? 0) * distance,
    (center[2] ?? 0) + (normDir[2] ?? 0) * distance,
  );
  if (mainCam.view_up) {
    const [viewUpX = 0, viewUpY = 0, viewUpZ = 0] = mainCam.view_up;
    camera.setViewUp(viewUpX, viewUpY, viewUpZ);
  }
}

export {
  alignCameraToMainCamera,
  computeSceneBounds,
  computeSceneBoundsInfo,
  resolveActiveEntries,
};
export type { MainCameraOptions, SceneBoundsInfo };
