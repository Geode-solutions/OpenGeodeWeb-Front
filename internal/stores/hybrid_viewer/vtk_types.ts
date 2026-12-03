import type { ModelComponentId, ModelIdentified } from "@ogw_front/types/identifiers";
import type { ModelComponentName, ModelComponentType } from "@ogw_front/types/model";
import type { AttributeName } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataName } from "@ogw_front/types/data";
import type { FiltersSnapshot } from "./filters_state";
import type { Vector3 } from "@kitware/vtk.js/types";
import type { ZScale } from "@ogw_front/types/geometry";
import type vtkActor from "@kitware/vtk.js/Rendering/Core/Actor";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";

// The camera state as exchanged with the viewer microservice (snake_case field names, plain arrays) - distinct from vtk.js's own vtkCamera object.
interface CameraOptions {
  focal_point: Vector3;
  view_up: Vector3;
  position: Vector3;
  view_angle: number;
  clipping_range: [number, number];
  distance: number;
}

// What a project saves of the viewer: the z scale, the camera and the tools
// What a project loads of the viewer: projects saved before the tools were have no filters
interface HybridViewerImportSnapshot {
  zScale?: ZScale;
  camera_options?: CameraOptions;
  filters?: Partial<FiltersSnapshot>;
}

interface HybridViewerSnapshot {
  zScale: ZScale;
  camera_options: CameraOptions | Record<string, unknown>;
  filters: FiltersSnapshot;
}

interface HybridDbEntry {
  actor: vtkActor;
  polydata: vtkPolyData;
  mapper: unknown;
  // The light viewable points as loaded, before the polydata is stretched over the exploded data
  compactPoints: Float64Array;
}

type HybridDb = Record<DataId, HybridDbEntry>;

interface HoverComponentInfo {
  name: ModelComponentName;
  id: ModelComponentId;
  type: ModelComponentType;
}

interface HoverData extends ModelIdentified {
  modelName: DataName | undefined;
  blockName: ModelComponentName | undefined;
  pickedId: unknown;
  fieldType: unknown;
  component: HoverComponentInfo | undefined;
  attributes: Record<AttributeName, unknown>;
}

// The image stream object returned by vtk.js's ImageStream.createViewStream(); vtk.js's own vtkViewStream type declares `onImageReady` with a zero-arg callback, which doesn't match how it's actually invoked at runtime (with the decoded image), so this describes the shape as it's actually used here.
interface ViewStreamLike {
  setSize: (width: number, height: number) => unknown;
  onImageReady: (callback: (event: { image: unknown }) => void) => void;
  // Stops observing the view's images
  delete: () => void;
}

export type { Vector3 } from "@kitware/vtk.js/types";
export type { default as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
export type { vtkCamera } from "@kitware/vtk.js/Rendering/Core/Camera";
export type { vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";
export type { vtkOpenGLRenderWindow } from "@kitware/vtk.js/Rendering/OpenGL/RenderWindow";
export type { vtkRenderWindow } from "@kitware/vtk.js/Rendering/Core/RenderWindow";
export type { vtkRenderer } from "@kitware/vtk.js/Rendering/Core/Renderer";
export type {
  CameraOptions,
  HybridDbEntry,
  HybridDb,
  HoverComponentInfo,
  HoverData,
  HybridViewerImportSnapshot,
  HybridViewerSnapshot,
  ViewStreamLike,
};
