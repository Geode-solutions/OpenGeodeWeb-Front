import type { ColorRGB, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { type EntrySources, cancelRefine, entrySourcesOf, refineSceneItem } from "./detail";
import type { HybridDbEntry, HybridPart, PartId, vtkRenderer } from "./vtk_types";
import {
  applyMeshActorStyle,
  applyMeshOverlayStyles,
  applyModelActorStyle,
  applyModelOverlayStyles,
  partColors,
} from "./entry_styles";
import {
  newHybridEntry,
  setEntryExplodedBounds,
  setEntryModelVisibility,
  setPartsComponentVisibility,
} from "./parts";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import type { Ref } from "vue";
import type { ZScale } from "@ogw_front/types/geometry";
import { base64ToArrayBuffer } from "./base64";
import { useHybridDb } from "./hybrid_db";
import type vtkPolyData from "@kitware/vtk.js/Common/DataModel/PolyData";
import { newInstance as vtkXMLPolyDataReader } from "@kitware/vtk.js/IO/XML/XMLPolyDataReader";

const WHITE: ColorRGB = { red: 255, green: 255, blue: 255 };

function createHybridPart(binaryLightViewable: LightViewable, color: ColorRGB): HybridPart {
  const reader = vtkXMLPolyDataReader();
  reader.parseAsArrayBuffer(base64ToArrayBuffer(binaryLightViewable));
  // oxlint-disable-next-line no-unsafe-type-assertion -- vtk.js's algorithm interface types getOutputData as `any`; this reader always produces polydata.
  const polydata = reader.getOutputData(0) as unknown as vtkPolyData;
  return { polydata, componentVisible: true, color };
}

// Styles are read here, once the geometry has loaded, so a change made during the load is drawn.
function createHybridEntry(
  dataId: DataId,
  sources: Readonly<EntrySources>,
  zScale: ZScale,
  previous: HybridDbEntry | undefined,
): HybridDbEntry {
  const componentTypes = sources.isModel ? sources.types : undefined;
  const colors = partColors(dataId, Object.keys(sources.lightViewables), componentTypes);
  const parts: Record<PartId, HybridPart> = {};
  for (const [partId, lightViewable] of Object.entries(sources.lightViewables)) {
    parts[partId] = createHybridPart(lightViewable, colors[partId] ?? WHITE);
  }
  // A rebuilt entry keeps the visibility of the data
  const entry = newHybridEntry(parts, previous?.modelVisible ?? true);
  entry.componentTypes = componentTypes;
  entry.actor.setScale(1, 1, zScale);
  if (sources.isModel) {
    applyModelActorStyle(entry, dataId);
    applyModelOverlayStyles(entry, dataId);
  } else {
    applyMeshActorStyle(entry, dataId);
    applyMeshOverlayStyles(entry, dataId);
  }
  setPartsComponentVisibility(entry, sources.hidden, false);
  return entry;
}

// The latest add or removal of each data.
// An add whose geometry loaded after a later add or removal of the same data is dropped.
const sceneGenerations = new Map<DataId, number>();
let lastGeneration = 0;

function nextGeneration(dataId: DataId): number {
  lastGeneration += 1;
  sceneGenerations.set(dataId, lastGeneration);
  return lastGeneration;
}

// Replacing an actor keeps the camera where the user left it
function replaceActor(
  renderer: vtkRenderer,
  previous: HybridDbEntry | undefined,
  entry: HybridDbEntry,
): void {
  const isFirst = !previous && renderer.getActors().length === 0;
  if (previous) {
    renderer.removeActor(previous.actor);
    if (previous.pointsOverlay) {
      renderer.removeActor(previous.pointsOverlay.actor);
    }
  }
  renderer.addActor(entry.actor);
  if (entry.pointsOverlay) {
    renderer.addActor(entry.pointsOverlay.actor);
  }
  if (isFirst) {
    renderer.resetCamera();
  }
}

interface AddOptions {
  // Read once the geometry is loaded, so a z-scaling set meanwhile applies
  zScale: Readonly<Ref<ZScale>>;
  // A rebuild of the same geometry (the detail replacing the bounding box) stays exploded
  keepExplode?: boolean;
}

// The scene z-scaling also applies to actors added after it was set
async function addSceneActor(
  dataId: DataId,
  { zScale, keepExplode = false }: Readonly<AddOptions>,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore();
  if (!genericRenderWindow.value) {
    return;
  }
  const hybridDb = useHybridDb();
  const generation = nextGeneration(dataId);
  const sources = await entrySourcesOf(dataId);
  if (sceneGenerations.get(dataId) !== generation) {
    return;
  }
  if (Object.keys(sources.lightViewables).length === 0) {
    return;
  }
  const previous = hybridDb[dataId];
  const entry = createHybridEntry(dataId, sources, zScale.value, previous);
  if (keepExplode && previous?.explodedBounds) {
    setEntryExplodedBounds(entry, previous.explodedBounds);
  }
  replaceActor(requireRenderWindow(genericRenderWindow).getRenderer(), previous, entry);
  hybridDb[dataId] = entry;
}

// The bounding box shown first is replaced by the simplified light viewable once computed.
// Same geometry, more detail: the data stays exploded.
async function refineSceneActor(dataId: DataId, zScale: Readonly<Ref<ZScale>>): Promise<void> {
  const hybridDb = useHybridDb();
  async function rebuild(id: DataId): Promise<void> {
    await addSceneActor(id, { zScale, keepExplode: true });
  }
  await refineSceneItem(dataId, { isInScene: (id) => hybridDb[id] !== undefined, rebuild });
}

function removeItem(dataId: DataId): void {
  const { genericRenderWindow } = useHybridViewerCore();
  const hybridDb = useHybridDb();
  nextGeneration(dataId);
  cancelRefine(dataId);
  if (!hybridDb[dataId]) {
    return;
  }
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.removeActor(hybridDb[dataId].actor);
  const { pointsOverlay } = hybridDb[dataId];
  if (pointsOverlay) {
    renderer.removeActor(pointsOverlay.actor);
  }
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  Reflect.deleteProperty(hybridDb, dataId);
}

function setVisibility(dataId: DataId, visibility: Visibility): void {
  const { genericRenderWindow } = useHybridViewerCore();
  const hybridDb = useHybridDb();
  if (!hybridDb[dataId]) {
    return;
  }
  setEntryModelVisibility(hybridDb[dataId], visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function setComponentsVisibility(
  modelId: DataId,
  componentIds: readonly PartId[],
  visibility: Visibility,
): void {
  const { genericRenderWindow } = useHybridViewerCore();
  const hybridDb = useHybridDb();
  if (!hybridDb[modelId]) {
    return;
  }
  setPartsComponentVisibility(hybridDb[modelId], componentIds, visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function clear(): void {
  const { genericRenderWindow } = useHybridViewerCore();
  const hybridDb = useHybridDb();
  // Pending adds no longer match any generation, pending details are ignored
  sceneGenerations.clear();
  for (const dataId of Object.keys(hybridDb)) {
    cancelRefine(dataId);
  }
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
  clear,
  createHybridPart,
  refineSceneActor,
  removeItem,
  setComponentsVisibility,
  setVisibility,
};
