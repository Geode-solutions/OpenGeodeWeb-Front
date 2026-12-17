import type { ColorRGBA, Opacity, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDbEntry, PointsOverlay } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { applyEntryVisibility } from "./parts";
import { entryStyler } from "./entry_styler";
import { newPointsOverlay } from "./points_overlay";
import { restyleEntry } from "./scene_styles";
import { toUnitRgb } from "@ogw_front/utils/rgb";

// The points of a mesh drawn over it, created with their stored style and added to the scene the first time
// They are shown
function pointsOverlayOf(viewerId: ViewerId, entry: HybridDbEntry, meshId: DataId): PointsOverlay {
  if (!entry.pointsOverlay) {
    entry.pointsOverlay = newPointsOverlay(
      entry,
      entryStyler(viewerId).meshOverlayStyles(meshId).points.color,
    );
    const { genericRenderWindow } = useHybridViewerCore(viewerId);
    requireRenderWindow(genericRenderWindow).getRenderer().addActor(entry.pointsOverlay.actor);
  }
  return entry.pointsOverlay;
}

// The points and edges the viewer draws over a mesh whose main element they are not
function setPointsVisibility(viewerId: ViewerId, meshId: DataId, visibility: Visibility): void {
  restyleEntry(viewerId, meshId, (entry) => {
    if (!visibility && !entry.pointsOverlay) {
      return;
    }
    pointsOverlayOf(viewerId, entry, meshId).visible = visibility;
    applyEntryVisibility(entry);
  });
}

// The alpha of the points color is their opacity; hidden points not drawn yet take it when first shown
function setPointsColor(viewerId: ViewerId, meshId: DataId, color: ColorRGBA): void {
  restyleEntry(viewerId, meshId, (entry) => {
    const property = entry.pointsOverlay?.actor.getProperty();
    property?.setColor(...toUnitRgb(color));
    property?.setOpacity(color.alpha);
  });
}

function setPointsOpacity(viewerId: ViewerId, meshId: DataId, opacity: Opacity): void {
  restyleEntry(viewerId, meshId, (entry) => {
    entry.pointsOverlay?.actor.getProperty().setOpacity(opacity);
  });
}

function setEdgesVisibility(viewerId: ViewerId, meshId: DataId, visibility: Visibility): void {
  restyleEntry(viewerId, meshId, (entry) => {
    entry.actor.getProperty().setEdgeVisibility(visibility);
  });
}

export { setEdgesVisibility, setPointsColor, setPointsOpacity, setPointsVisibility };
