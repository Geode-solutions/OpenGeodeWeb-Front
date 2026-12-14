import type { HybridDbEntry, PartId, vtkRenderer } from "./vtk_types";
import { entrySourcesOf, forgetRefine, refineSceneItem } from "./detail";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import { setEntryModelVisibility, setPartsComponentVisibility } from "./parts";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Ref } from "vue";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { createHybridEntry } from "./entry_build";
import { useHybridDb } from "./hybrid_db";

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

// The actor of a data leaves the scene, and its entry the light view
function dropEntry(dataId: DataId): void {
  const hybridDb = useHybridDb();
  const entry = hybridDb[dataId];
  if (!entry) {
    return;
  }
  const { genericRenderWindow } = useHybridViewerCore();
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.removeActor(entry.actor);
  if (entry.pointsOverlay) {
    renderer.removeActor(entry.pointsOverlay.actor);
  }
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
  Reflect.deleteProperty(hybridDb, dataId);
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
  // Nothing to draw any more, e.g. a CRS change leaving no geometry: the previous actor goes
  if (Object.keys(sources.lightViewables).length === 0) {
    dropEntry(dataId);
    return;
  }
  const previous = hybridDb[dataId];
  const entry = createHybridEntry(dataId, sources, {
    zScale: zScale.value,
    // A rebuilt entry keeps the visibility of the data
    modelVisible: previous?.modelVisible ?? true,
    explodedBounds: keepExplode ? previous?.explodedBounds : undefined,
  });
  const renderWindow = requireRenderWindow(genericRenderWindow);
  replaceActor(renderWindow.getRenderer(), previous, entry);
  hybridDb[dataId] = markRaw(entry);
  // Drawn at once: otherwise the light view keeps showing the bounding box the detail replaced
  renderWindow.getRenderWindow().render();
}

// The bounding box shown first is replaced by the simplified light viewable once computed.
// Same geometry, more detail: the data stays exploded.
async function refineSceneActor(dataId: DataId, zScale: Readonly<Ref<ZScale>>): Promise<void> {
  async function rebuild(id: DataId): Promise<void> {
    await addSceneActor(id, { zScale, keepExplode: true });
  }
  // Added and not removed since, drawn or not: a restored project has no light viewable to draw before the detail
  await refineSceneItem(dataId, { isInScene: (id) => sceneGenerations.has(id), rebuild });
}

// Its pending add and refine are ignored, and the data leaves both maps
function removeItem(dataId: DataId): void {
  sceneGenerations.delete(dataId);
  forgetRefine(dataId);
  dropEntry(dataId);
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
    forgetRefine(dataId);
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
  refineSceneActor,
  removeItem,
  setComponentsVisibility,
  setVisibility,
};
