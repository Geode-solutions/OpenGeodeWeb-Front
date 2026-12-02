import { type EntrySources, entrySourcesOf } from "./detail";
import type { HybridDb, HybridDbEntry, HybridPart, PartId } from "./vtk_types";
import { applyPartVisibility, entryActors, setPartsComponentVisibility } from "./parts";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import { ACTOR_COLOR } from "./constants";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { base64ToArrayBuffer } from "./base64";
import { newInstance as vtkActor } from "@kitware/vtk.js/Rendering/Core/Actor";
import { newInstance as vtkMapper } from "@kitware/vtk.js/Rendering/Core/Mapper";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

function createHybridPart(binaryLightViewable: LightViewable, zScale: ZScale): HybridPart {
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
  return { actor, polydata, mapper, compactPoints, componentVisible: true };
}

function createHybridEntry(
  { lightViewables, hidden }: Readonly<EntrySources>,
  zScale: ZScale,
  previous: HybridDbEntry | undefined,
): HybridDbEntry {
  const parts: Record<PartId, HybridPart> = {};
  for (const [partId, lightViewable] of Object.entries(lightViewables)) {
    parts[partId] = createHybridPart(lightViewable, zScale);
  }
  // A rebuilt entry keeps the visibility of the data
  const entry: HybridDbEntry = { parts, modelVisible: previous?.modelVisible ?? true };
  setPartsComponentVisibility(entry, hidden, false);
  return entry;
}

// The scene z-scaling also applies to actors added after it was set
async function addSceneActor(hybridDb: HybridDb, dataId: DataId, zScale: ZScale): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore();
  if (!genericRenderWindow.value) {
    return;
  }
  const sources = await entrySourcesOf(dataId);
  if (Object.keys(sources.lightViewables).length === 0) {
    return;
  }
  const previous = hybridDb[dataId];
  const entry = createHybridEntry(sources, zScale, previous);
  const renderer = genericRenderWindow.value.getRenderer();
  // Replacing an actor keeps the camera where the user left it
  const isFirst = !previous && renderer.getActors().length === 0;
  if (previous) {
    for (const actor of entryActors(previous)) {
      renderer.removeActor(actor);
    }
  }
  for (const actor of entryActors(entry)) {
    renderer.addActor(actor);
  }
  if (isFirst) {
    renderer.resetCamera();
  }
  hybridDb[dataId] = entry;
}

function removeSceneActor(hybridDb: HybridDb, dataId: DataId): void {
  const { genericRenderWindow } = useHybridViewerCore();
  if (!hybridDb[dataId]) {
    return;
  }
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  for (const actor of entryActors(hybridDb[dataId])) {
    renderer.removeActor(actor);
  }
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  Reflect.deleteProperty(hybridDb, dataId);
}

function setSceneActorVisibility(hybridDb: HybridDb, dataId: DataId, visibility: Visibility): void {
  const { genericRenderWindow } = useHybridViewerCore();
  if (!hybridDb[dataId]) {
    return;
  }
  hybridDb[dataId].modelVisible = visibility;
  applyPartVisibility(hybridDb[dataId]);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function setSceneComponentsVisibility(
  hybridDb: HybridDb,
  modelId: DataId,
  componentIds: readonly PartId[],
  visibility: Visibility,
): void {
  const { genericRenderWindow } = useHybridViewerCore();
  if (!hybridDb[modelId]) {
    return;
  }
  setPartsComponentVisibility(hybridDb[modelId], componentIds, visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function clearSceneActors(hybridDb: HybridDb): void {
  const { genericRenderWindow } = useHybridViewerCore();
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

export {
  addSceneActor,
  clearSceneActors,
  createHybridPart,
  removeSceneActor,
  setSceneActorVisibility,
  setSceneComponentsVisibility,
};
