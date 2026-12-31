import type { HybridDbEntry, PartId, vtkRenderer } from "./vtk_types";
import { entrySourcesOf, forgetRefine, refineSceneItem } from "./detail";
import { released, requireRenderWindow, useHybridViewerCore } from "./core";
import { setEntryModelVisibility, setPartsComponentVisibility } from "./parts";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { Ref } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { ZScale } from "@ogw_front/types/geometry";
import { createHybridEntry } from "./entry_build";
import { isSceneOnMap } from "./camera_orientation";
import { useHybridDb } from "./hybrid_db";

// The latest add or removal of each data, in each viewer.
// An add whose geometry loaded after a later add or removal of the same data is dropped.
const sceneGenerations = new Map<ViewerId, Map<DataId, number>>();
let lastGeneration = 0;

function viewerGenerations(viewerId: ViewerId): Map<DataId, number> {
  let generations = sceneGenerations.get(viewerId);
  if (!generations) {
    generations = new Map();
    sceneGenerations.set(viewerId, generations);
  }
  return generations;
}

function nextGeneration(viewerId: ViewerId, dataId: DataId): number {
  lastGeneration += 1;
  viewerGenerations(viewerId).set(dataId, lastGeneration);
  return lastGeneration;
}

// Replacing an actor keeps the camera where the user left it, and so does a first one on the map
function replaceActor(
  viewerId: ViewerId,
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
  if (!isFirst) {
    return;
  }
  if (isSceneOnMap(viewerId)) {
    renderer.resetCameraClippingRange();
  } else {
    renderer.resetCamera();
  }
}

// The actor of a data leaves the scene, and its entry the light view
function dropEntry(viewerId: ViewerId, dataId: DataId): void {
  const hybridDb = useHybridDb(viewerId);
  const entry = hybridDb[dataId];
  if (!entry) {
    return;
  }
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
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
  viewerId: ViewerId,
  dataId: DataId,
  { zScale, keepExplode = false }: Readonly<AddOptions>,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const shownWindow = genericRenderWindow.value;
  if (!shownWindow) {
    return;
  }
  const hybridDb = useHybridDb(viewerId);
  const generation = nextGeneration(viewerId, dataId);
  const sources = await entrySourcesOf(viewerId, dataId);
  if (
    released(genericRenderWindow, shownWindow) ||
    sceneGenerations.get(viewerId)?.get(dataId) !== generation
  ) {
    return;
  }
  // Nothing to draw any more, e.g. a CRS change leaving no geometry: the previous actor goes
  if (Object.keys(sources.lightViewables).length === 0) {
    dropEntry(viewerId, dataId);
    return;
  }
  const previous = hybridDb[dataId];
  const entry = createHybridEntry(viewerId, dataId, sources, {
    zScale: zScale.value,
    // A rebuilt entry keeps the visibility of the data
    modelVisible: previous?.modelVisible ?? true,
    explodedBounds: keepExplode ? previous?.explodedBounds : undefined,
  });
  const renderWindow = requireRenderWindow(genericRenderWindow);
  hybridDb[dataId] = markRaw(entry);
  replaceActor(viewerId, renderWindow.getRenderer(), previous, entry);
  // Drawn at once: otherwise the light view keeps showing the bounding box the detail replaced
  renderWindow.getRenderWindow().render();
}

// The bounding box shown first is replaced by the simplified light viewable once computed.
// Same geometry, more detail: the data stays exploded.
async function refineSceneActor(
  viewerId: ViewerId,
  dataId: DataId,
  zScale: Readonly<Ref<ZScale>>,
): Promise<void> {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const shownWindow = genericRenderWindow.value;
  async function rebuild(id: DataId): Promise<void> {
    await addSceneActor(viewerId, id, { zScale, keepExplode: true });
  }
  // Added and not removed since, drawn or not: a restored project has no light viewable to draw before the detail
  await refineSceneItem(viewerId, dataId, {
    isInScene: (id) =>
      !released(genericRenderWindow, shownWindow) &&
      (sceneGenerations.get(viewerId)?.has(id) ?? false),
    rebuild,
  });
}

// Its pending add and refine are ignored, and the data leaves both maps
function removeItem(viewerId: ViewerId, dataId: DataId): void {
  sceneGenerations.get(viewerId)?.delete(dataId);
  forgetRefine(viewerId, dataId);
  dropEntry(viewerId, dataId);
}

function setVisibility(viewerId: ViewerId, dataId: DataId, visibility: Visibility): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const hybridDb = useHybridDb(viewerId);
  if (!hybridDb[dataId]) {
    return;
  }
  setEntryModelVisibility(hybridDb[dataId], visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function setComponentsVisibility(
  viewerId: ViewerId,
  modelId: DataId,
  componentIds: readonly PartId[],
  visibility: Visibility,
): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const hybridDb = useHybridDb(viewerId);
  if (!hybridDb[modelId]) {
    return;
  }
  setPartsComponentVisibility(hybridDb[modelId], componentIds, visibility);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
}

function clear(viewerId: ViewerId): void {
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  const hybridDb = useHybridDb(viewerId);
  // Pending adds no longer match any generation, pending details are ignored
  sceneGenerations.delete(viewerId);
  for (const dataId of Object.keys(hybridDb)) {
    forgetRefine(viewerId, dataId);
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
