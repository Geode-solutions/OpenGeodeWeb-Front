import type { HybridDbEntry, PartId } from "./vtk_types";
import { applyEntryVisibility, setPartsColor } from "./parts";
import {
  componentLightColors,
  modelBoxLightColor,
  modelLightEdges,
  modelLightPointSize,
  modelLightPointsVisibility,
} from "@ogw_internal/stores/data_style/light/model/light_colors";
import {
  meshLightStyle,
  meshOverlayStyles,
} from "@ogw_internal/stores/data_style/light/mesh/light_style";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { ModelComponentType } from "@ogw_front/types/model";
import { RGB_MAX } from "./constants";
import { newPointsOverlay } from "./points_overlay";

// The color of each part as the viewer draws it: a model component's color (its bounding box takes
// The model's surfaces color), else the mesh's
function partColors(
  dataId: DataId,
  partIds: readonly PartId[],
  componentTypes: Readonly<Record<ModelComponentId, ModelComponentType>> | undefined,
): Record<PartId, ColorRGB> {
  if (!componentTypes) {
    const { color } = meshLightStyle(dataId);
    return Object.fromEntries(partIds.map((partId) => [partId, color]));
  }
  const colors = componentLightColors(dataId, componentTypes);
  const boxColor = modelBoxLightColor(dataId);
  return Object.fromEntries(partIds.map((partId) => [partId, colors[partId] ?? boxColor]));
}

// A mesh actor takes the opacity, point size and line width the viewer gives the mesh
function applyMeshActorStyle(entry: HybridDbEntry, meshId: DataId): void {
  const { opacity, pointSize, lineWidth } = meshLightStyle(meshId);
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
  const property = entry.actor.getProperty();
  property.setPointSize(modelLightPointSize(modelId));
  const edges = modelLightEdges(modelId);
  property.setEdgeVisibility(edges.visibility);
  property.setLineWidth(edges.width);
}

// The points and edges drawn over the mesh start as the viewer draws them
function applyMeshOverlayStyles(entry: HybridDbEntry, meshId: DataId): void {
  const { points, edges } = meshOverlayStyles(meshId);
  const property = entry.actor.getProperty();
  property.setEdgeVisibility(edges.visibility);
  if (edges.color) {
    property.setEdgeColor(
      edges.color.red / RGB_MAX,
      edges.color.green / RGB_MAX,
      edges.color.blue / RGB_MAX,
    );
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
  if (!modelLightPointsVisibility(modelId)) {
    return;
  }
  const overlay = newPointsOverlay(entry, undefined);
  overlay.visible = true;
  entry.pointsOverlay = overlay;
  applyEntryVisibility(entry);
}

// The light parts, actor and overlays take the styles stored now, e.g. after an attribute coloring changed
function refreshEntryStyles(entry: HybridDbEntry, dataId: DataId): void {
  const colors = partColors(dataId, Object.keys(entry.parts), entry.componentTypes);
  for (const [partId, color] of Object.entries(colors)) {
    setPartsColor(entry, [partId], color);
  }
  if (entry.componentTypes) {
    applyModelActorStyle(entry, dataId);
    return;
  }
  applyMeshActorStyle(entry, dataId);
  const { points, edges } = meshOverlayStyles(dataId);
  if (edges.color) {
    entry.actor
      .getProperty()
      .setEdgeColor(
        edges.color.red / RGB_MAX,
        edges.color.green / RGB_MAX,
        edges.color.blue / RGB_MAX,
      );
  }
  const overlayProperty = entry.pointsOverlay?.actor.getProperty();
  if (points.color && overlayProperty) {
    overlayProperty.setColor(
      points.color.red / RGB_MAX,
      points.color.green / RGB_MAX,
      points.color.blue / RGB_MAX,
    );
    overlayProperty.setOpacity(points.color.alpha);
  }
}

export {
  applyMeshActorStyle,
  applyMeshOverlayStyles,
  applyModelActorStyle,
  applyModelOverlayStyles,
  partColors,
  refreshEntryStyles,
};
