import type {
  CameraOptions,
  HybridDb,
  vtkActor as VtkActorInstance,
  vtkGenericRenderWindow as VtkGenericRenderWindow,
  vtkCamera,
} from "./vtk_types";
import { createHybridDbEntry, fetchBinaryLightViewable } from "./light_viewable";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import viewer_schemas, {
  type ViewerSetBackgroundColorParams,
} from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { RGB_MAX } from "./constants";
import type { SceneId } from "@ogw_internal/stores/scenes/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import { getCameraOptions } from "./camera_animation";
import { getDefaultSceneStyle } from "@ogw_front/utils/default_styles";
import { loadScenesStore } from "@ogw_internal/stores/scenes/load_store";
import { runInSceneScope } from "@ogw_internal/stores/scenes/scene_scope";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { newInstance as vtkGenericRenderWindow } from "@kitware/vtk.js/Rendering/Misc/GenericRenderWindow";

// The local renderer shows while the camera moves: it starts on the scene background the viewer gets after a reset
function localBackgroundColor(): [number, number, number] {
  const { red, green, blue } = getDefaultSceneStyle().background_color;
  return [red / RGB_MAX, green / RGB_MAX, blue / RGB_MAX];
}

// The render window drawing the scene locally while its camera moves
function createLocalRenderWindow(): VtkGenericRenderWindow {
  return vtkGenericRenderWindow({
    background: localBackgroundColor(),
    listenWindowResize: false,
  });
}

async function applyBackgroundColor(
  sceneId: SceneId,
  color: ViewerSetBackgroundColorParams["color"],
): Promise<void> {
  const { genericRenderWindow, remoteRender } = useHybridViewerCore(sceneId);
  const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
  renderer.setBackground([color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX]);
  const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
  renderWindow.render();
  const viewerStore = useViewerStore();
  const schema = viewer_schemas.opengeodeweb_viewer.viewer.set_background_color;
  const params = {
    scene_id: sceneId,
    color,
  };
  await viewerStore.request({
    schema,
    params,
  });
  await remoteRender();
}

// The actors are stretched along z around the origin: translate the camera along z so the point it looks at stays under it, keeping the user's view instead of jumping back to the whole scene.
function followZScaling(camera: vtkCamera, ratio: number): void {
  const [focalX, focalY, focalZ] = camera.getFocalPoint();
  const [positionX, positionY, positionZ] = camera.getPosition();
  const offset = focalZ * (ratio - 1);
  camera.setFocalPoint(focalX, focalY, focalZ + offset);
  camera.setPosition(positionX, positionY, positionZ + offset);
}

// Stretches the local actors along z, the camera following the point it looks at
function stretchLocalScene(
  renderWindow: VtkGenericRenderWindow,
  z_scale: number,
  ratio: number,
): CameraOptions {
  const renderer = renderWindow.getRenderer();
  // oxlint-disable-next-line no-unsafe-type-assertion -- renderer.getActors() is typed as vtkProp[] in vtk.js, but this scene only ever adds vtkActor instances.
  for (const actor of renderer.getActors() as VtkActorInstance[]) {
    const scale = actor.getScale();
    actor.setScale(scale[0] ?? 1, scale[1] ?? 1, z_scale);
  }
  const camera = renderer.getActiveCamera();
  followZScaling(camera, ratio);
  renderer.resetCameraClippingRange();
  renderWindow.getRenderWindow().render();
  return getCameraOptions(camera);
}

interface HybridViewerScene {
  hybridDb: HybridDb;
  zScale: Ref<number>;
  addItem: (dataId: DataId) => Promise<void>;
  removeItem: (dataId: DataId) => void;
  setVisibility: (dataId: DataId, visibility: Visibility) => void;
  setZScaling: (z_scale: number, propagate?: boolean) => Promise<void>;
  setBackgroundColor: (color: ViewerSetBackgroundColorParams["color"]) => Promise<void>;
  clear: () => void;
}

function createHybridViewerScene(sceneId: SceneId): HybridViewerScene {
  const hybridDb = reactive<HybridDb>({});
  const zScale = ref(1);

  async function addItem(dataId: DataId): Promise<void> {
    const { genericRenderWindow } = useHybridViewerCore(sceneId);
    if (!genericRenderWindow.value) {
      return;
    }
    const binaryLightViewable = await fetchBinaryLightViewable(dataId);
    if (binaryLightViewable === undefined) {
      return;
    }
    // The scene z-scaling also applies to actors added after it was set
    const entry = createHybridDbEntry(binaryLightViewable, zScale.value);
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

  function removeItem(dataId: DataId): void {
    const { genericRenderWindow } = useHybridViewerCore(sceneId);
    if (!hybridDb[dataId]) {
      return;
    }
    const renderer = requireRenderWindow(genericRenderWindow).getRenderer();
    renderer.removeActor(hybridDb[dataId].actor);
    const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
    renderWindow.render();
    Reflect.deleteProperty(hybridDb, dataId);
  }

  function setVisibility(dataId: DataId, visibility: Visibility): void {
    const { genericRenderWindow } = useHybridViewerCore(sceneId);
    if (!hybridDb[dataId]) {
      return;
    }
    hybridDb[dataId].actor.setVisibility(visibility);
    const renderWindow = requireRenderWindow(genericRenderWindow).getRenderWindow();
    renderWindow.render();
  }

  // Stretches the local and the viewer scenes, then the linked scenes, which do not propagate back
  async function setZScaling(z_scale: number, propagate = true): Promise<void> {
    const { genericRenderWindow, remoteRender } = useHybridViewerCore(sceneId);
    const ratio = z_scale / zScale.value;
    zScale.value = z_scale;
    // A scene not shown yet keeps its z-scaling: its actors take it when they are added
    let camera_options: CameraOptions | undefined = undefined;
    if (genericRenderWindow.value) {
      camera_options = stretchLocalScene(genericRenderWindow.value, z_scale, ratio);
    }
    const viewerStore = useViewerStore();
    await viewerStore.request({
      schema: viewer_schemas.opengeodeweb_viewer.viewer.set_z_scaling,
      params: {
        scene_id: sceneId,
        z_scale,
      },
    });
    if (camera_options) {
      await viewerStore.request({
        schema: viewer_schemas.opengeodeweb_viewer.viewer.update_camera,
        params: {
          scene_id: sceneId,
          camera_options,
        },
      });
    }
    await remoteRender();
    if (propagate) {
      const scenesStore = await loadScenesStore();
      await scenesStore.propagateCamera(sceneId);
    }
  }

  async function setBackgroundColor(color: ViewerSetBackgroundColorParams["color"]): Promise<void> {
    await applyBackgroundColor(sceneId, color);
  }

  function clear(): void {
    const { genericRenderWindow } = useHybridViewerCore(sceneId);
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

  return {
    hybridDb,
    zScale,
    addItem,
    removeItem,
    setVisibility,
    setZScaling,
    setBackgroundColor,
    clear,
  };
}

// One instance per scene (runInSceneScope, rather than merged into the parent hybridViewer store) so sibling slices, e.g. camera.ts and ruler.ts, can read hybridDb/setZScaling directly without importing the parent store and creating a cycle. A Pinia store would work too but its $id/$patch/... properties would leak into the composed store's spread and collapse its inferred type.
function useHybridViewerScene(sceneId: SceneId): HybridViewerScene {
  return runInSceneScope(sceneId, "hybridViewerScene", () => createHybridViewerScene(sceneId));
}

export { createLocalRenderWindow, followZScaling, localBackgroundColor, useHybridViewerScene };
export type { HybridViewerScene };
