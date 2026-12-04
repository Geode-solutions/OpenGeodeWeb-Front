import type { HybridDb, HybridDbEntry } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import { ACTOR_COLOR } from "./constants";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { base64ToArrayBuffer } from "./base64";
import { useDataStore } from "@ogw_front/stores/data";
import { newInstance as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

async function fetchBinaryLightViewable(dataId: DataId): Promise<LightViewable | undefined> {
  const dataStore = useDataStore();
  const isViewable = await dataStore.fetchIsViewable(dataId);
  if (!isViewable) {
    return undefined;
  }
  const value = await dataStore.item(dataId);
  return value.binary_light_viewable;
}

function createHybridDbEntry(binaryLightViewable: LightViewable, zScale: ZScale): HybridDbEntry {
  const reader = vtkXMLPolyDataReader();
  reader.parseAsArrayBuffer(base64ToArrayBuffer(binaryLightViewable));
  const actor = vtkActor();
  const mapper = vtkMapper();
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js's algorithm interface types getOutputData as `any`; this reader always produces polydata.
  const polydata = reader.getOutputData(0) as unknown as vtkPolyData;
  mapper.setInputData(polydata);
  const property = actor.getProperty();
  property.setColor(ACTOR_COLOR);
  actor.setMapper(mapper);
  actor.setScale(1, 1, zScale);
  const compactPoints = Float64Array.from(polydata.getPoints().getData());
  return { actor, polydata, mapper, compactPoints };
}

// The scene z-scaling also applies to actors added after it was set
async function addSceneActor(
  viewerId: ViewerId,
  hybridDb: HybridDb,
  dataId: DataId,
  zScale: ZScale,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  if (!genericRenderWindow.value) {
    return;
  }
  const binaryLightViewable = await fetchBinaryLightViewable(dataId);
  if (binaryLightViewable === undefined) {
    return;
  }
  const entry = createHybridDbEntry(binaryLightViewable, zScale);
  const renderer = genericRenderWindow.value.getRenderer();
  // Replacing an actor keeps the camera where the user left it
  const isFirst = !hybridDb[dataId] && renderer.getActors().length === 0;
  if (hybridDb[dataId]) {
    renderer.removeActor(hybridDb[dataId].actor);
  }
  renderer.addActor(entry.actor);
  if (isFirst) {
    renderer.resetCamera();
  }
  hybridDb[dataId] = entry;
}

function removeSceneActor(viewerId: ViewerId, hybridDb: HybridDb, dataId: DataId): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  if (!hybridDb[dataId]) {
    return;
  }
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.removeActor(hybridDb[dataId].actor);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  Reflect.deleteProperty(hybridDb, dataId);
}

function setSceneActorVisibility(
  viewerId: ViewerId,
  hybridDb: HybridDb,
  dataId: DataId,
  visibility: Visibility,
): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  if (!hybridDb[dataId]) {
    return;
  }
  hybridDb[dataId].actor.setVisibility(visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function clearSceneActors(viewerId: ViewerId, hybridDb: HybridDb): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  for (const actor of renderer.getActors()) {
    renderer.removeActor(actor);
  }
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  for (const dataId of Object.keys(hybridDb)) {
    Reflect.deleteProperty(hybridDb, dataId);
  }
}

export { addSceneActor, clearSceneActors, removeSceneActor, setSceneActorVisibility };
