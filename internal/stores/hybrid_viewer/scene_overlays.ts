import type { ColorRGBA, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDb, HybridDbEntry, PointsOverlay } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { RGB_MAX } from "./constants";
import { applyEntryVisibility } from "./parts";
import { meshOverlayStyles } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { newPointsOverlay } from "./points_overlay";
import { restyleEntry } from "./scene_styles";

interface SceneOverlays {
  setPointsVisibility: (meshId: DataId, visibility: Visibility) => void;
  setPointsColor: (meshId: DataId, color: ColorRGBA) => void;
  setPointsOpacity: (meshId: DataId, opacity: Opacity) => void;
  setEdgesVisibility: (meshId: DataId, visibility: Visibility) => void;
}

// The points of a mesh drawn over it, created with their stored style and added to the scene the first time
// They are shown
function pointsOverlayOf(entry: HybridDbEntry, meshId: DataId): PointsOverlay {
  if (!entry.pointsOverlay) {
    entry.pointsOverlay = newPointsOverlay(entry, meshOverlayStyles(meshId).points.color);
    const { genericRenderWindow } = useHybridViewerCore();
    requireRenderWindow(genericRenderWindow).getRenderer().addActor(entry.pointsOverlay.actor);
  }
  return entry.pointsOverlay;
}

// The points and edges the viewer draws over a mesh whose main element they are not
function useSceneOverlays(hybridDb: HybridDb): SceneOverlays {
  function setPointsVisibility(meshId: DataId, visibility: Visibility): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      if (!visibility && !entry.pointsOverlay) {
        return;
      }
      pointsOverlayOf(entry, meshId).visible = visibility;
      applyEntryVisibility(entry);
    });
  }

  // The alpha of the points color is their opacity; hidden points not drawn yet take it when first shown
  function setPointsColor(meshId: DataId, color: ColorRGBA): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      const property = entry.pointsOverlay?.actor.getProperty();
      property?.setColor(color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX);
      property?.setOpacity(color.alpha);
    });
  }

  function setPointsOpacity(meshId: DataId, opacity: Opacity): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      entry.pointsOverlay?.actor.getProperty().setOpacity(opacity);
    });
  }

  function setEdgesVisibility(meshId: DataId, visibility: Visibility): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      entry.actor.getProperty().setEdgeVisibility(visibility);
    });
  }

  return { setPointsVisibility, setPointsColor, setPointsOpacity, setEdgesVisibility };
}

export { useSceneOverlays };
