import type { ColorRGBA, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDb, HybridDbEntry, PointsOverlay } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { RGB_MAX } from "./constants";
import { applyEntryVisibility } from "./parts";
import { newPointsOverlay } from "./points_overlay";
import { restyleEntry } from "./scene_styles";

interface SceneOverlays {
  setPointsVisibility: (meshId: DataId, visibility: Visibility) => void;
  setPointsColor: (meshId: DataId, color: ColorRGBA) => void;
  setPointsOpacity: (meshId: DataId, opacity: Opacity) => void;
  setEdgesVisibility: (meshId: DataId, visibility: Visibility) => void;
}

// The points of a mesh drawn over it, created and added to the scene the first time they are styled
function pointsOverlayOf(entry: HybridDbEntry): PointsOverlay {
  if (!entry.pointsOverlay) {
    entry.pointsOverlay = newPointsOverlay(entry);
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
      pointsOverlayOf(entry).visible = visibility;
      applyEntryVisibility(entry);
    });
  }

  // The alpha of the points color is their opacity
  function setPointsColor(meshId: DataId, color: ColorRGBA): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      const property = pointsOverlayOf(entry).actor.getProperty();
      property.setColor(color.red / RGB_MAX, color.green / RGB_MAX, color.blue / RGB_MAX);
      property.setOpacity(color.alpha);
    });
  }

  function setPointsOpacity(meshId: DataId, opacity: Opacity): void {
    restyleEntry(hybridDb, meshId, (entry) => {
      pointsOverlayOf(entry).actor.getProperty().setOpacity(opacity);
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
