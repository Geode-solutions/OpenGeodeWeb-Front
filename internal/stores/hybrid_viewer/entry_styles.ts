import { applyEntryVisibility, setPartsColor } from "./parts";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { HybridDbEntry } from "./vtk_types";
import { entryStyler } from "./entry_styler";
import { newPointsOverlay } from "./points_overlay";
import { toUnitRgb } from "@ogw_front/utils/rgb";

// A mesh actor takes the opacity, point size and line width the viewer gives the mesh
function applyMeshActorStyle(entry: HybridDbEntry, meshId: DataId): void {
  const { opacity, pointSize, lineWidth } = entryStyler().meshStyle(meshId);
  const property = entry.actor.getProperty();
  property.setOpacity(opacity);
  if (pointSize !== undefined) {
    property.setPointSize(pointSize);
  }
  if (lineWidth !== undefined) {
    property.setLineWidth(lineWidth);
  }
}

// A model actor draws its corners with the model's points size, and the edges of its polygons as the model edges
// Style says (VTK has one line width per actor: its lines take the edges width too)
function applyModelActorStyle(entry: HybridDbEntry, modelId: DataId): void {
  const { pointSize, edges } = entryStyler().modelStyle(modelId);
  const property = entry.actor.getProperty();
  property.setPointSize(pointSize);
  property.setEdgeVisibility(edges.visibility);
  property.setLineWidth(edges.width);
}

// The points and edges drawn over the mesh start as the viewer draws them
function applyMeshOverlayStyles(entry: HybridDbEntry, meshId: DataId): void {
  const { points, edges } = entryStyler().meshOverlayStyles(meshId);
  const property = entry.actor.getProperty();
  property.setEdgeVisibility(edges.visibility);
  if (edges.color) {
    property.setEdgeColor(...toUnitRgb(edges.color));
  }
  if (!points.visibility) {
    return;
  }
  const overlay = newPointsOverlay(entry, points.color);
  overlay.visible = true;
  entry.pointsOverlay = overlay;
  applyEntryVisibility(entry);
}

// The points drawn over a model start as the viewer draws them
function applyModelOverlayStyles(entry: HybridDbEntry, modelId: DataId): void {
  if (!entryStyler().modelStyle(modelId).pointsVisibility) {
    return;
  }
  const overlay = newPointsOverlay(entry, undefined);
  overlay.visible = true;
  entry.pointsOverlay = overlay;
  applyEntryVisibility(entry);
}

// The light parts, actor and overlays take the styles stored now, e.g. after an attribute coloring changed
function refreshEntryStyles(entry: HybridDbEntry, dataId: DataId): void {
  const styler = entryStyler();
  const colors = styler.partColors(dataId, Object.keys(entry.parts), entry.componentTypes);
  for (const [partId, color] of Object.entries(colors)) {
    setPartsColor(entry, [partId], color);
  }
  if (entry.componentTypes) {
    applyModelActorStyle(entry, dataId);
    return;
  }
  applyMeshActorStyle(entry, dataId);
  const { points, edges } = styler.meshOverlayStyles(dataId);
  if (edges.color) {
    entry.actor.getProperty().setEdgeColor(...toUnitRgb(edges.color));
  }
  const overlayProperty = entry.pointsOverlay?.actor.getProperty();
  if (points.color && overlayProperty) {
    overlayProperty.setColor(...toUnitRgb(points.color));
    overlayProperty.setOpacity(points.color.alpha);
  }
}

export {
  applyMeshActorStyle,
  applyMeshOverlayStyles,
  applyModelActorStyle,
  applyModelOverlayStyles,
  refreshEntryStyles,
};
