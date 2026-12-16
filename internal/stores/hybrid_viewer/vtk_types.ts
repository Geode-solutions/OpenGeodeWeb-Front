import type { AttributeName, ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import type { Bounds, ZScale } from "@ogw_front/types/geometry";
import type { ModelComponentId, ModelIdentified } from "@ogw_front/types/identifiers";
import type { ModelComponentName, ModelComponentType } from "@ogw_front/types/model";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataName } from "@ogw_front/types/data";
import type { FiltersSnapshot } from "./filters_state";
import type { Vector3 } from "@kitware/vtk.js/types";
import type vtkActor from "@kitware/vtk.js/Rendering/Core/Actor";
import type vtkMapper from "@kitware/vtk.js/Rendering/Core/Mapper";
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

// The geometry of a whole mesh, or of one mesh component of a model, as loaded, and its color, whose alpha is its
// Opacity
interface HybridPart {
  polydata: vtkPolyData;
  componentVisible: boolean;
  color: ColorRGBA;
}

// The data id (DataId) for a mesh part, the component id (ModelComponentId) for a model one
type PartId = string;

// The points of a mesh drawn over it while their visibility is on: the merged polydata as points only
interface PointsOverlay {
  actor: vtkActor;
  mapper: vtkMapper;
  visible: boolean;
}

// One actor per data, drawing its visible parts merged in one polydata: one draw call per data.
// The actor is shown when the data is visible and at least one of its parts is.
interface HybridDbEntry {
  actor: vtkActor;
  mapper: vtkMapper;
  // The merged visible parts the actor draws, one color per cell
  polydata: vtkPolyData;
  // The cell id ranges [start, end) of each visible part in polydata
  cellRanges: Record<PartId, [number, number][]>;
  parts: Record<PartId, HybridPart>;
  modelVisible: boolean;
  // The bounds of the exploded data in the viewer, undefined while compact
  explodedBounds: Bounds | undefined;
  // Created the first time the points of the mesh are shown
  pointsOverlay: PointsOverlay | undefined;
  // The type of each component of a model, to restyle its parts; undefined for a mesh
  componentTypes: Record<ModelComponentId, ModelComponentType> | undefined;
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
  // The images vtk.js decodes the received frames with, not exposed by its own types
  get: (name: "imageDecodingPool") => { imageDecodingPool: Pick<HTMLImageElement, "onload">[] };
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
  HybridPart,
  PartId,
  PointsOverlay,
  HoverComponentInfo,
  HoverData,
  HybridViewerImportSnapshot,
  HybridViewerSnapshot,
  ViewStreamLike,
};
