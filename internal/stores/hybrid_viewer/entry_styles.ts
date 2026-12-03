import type { HybridDbEntry, PartId } from "./vtk_types";
import {
  componentLightColors,
  modelBoxLightColor,
  modelLightPointSize,
} from "@ogw_internal/stores/data_style/light/model/light_colors";
import {
  meshLightStyle,
  meshOverlayStyles,
} from "@ogw_internal/stores/data_style/light/mesh/light_style";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { EntrySources } from "./detail";
import { RGB_MAX } from "./constants";
import { applyEntryVisibility } from "./parts";
import { newPointsOverlay } from "./points_overlay";

// The color of each part as the viewer draws it: a model component's color (its bounding box takes
// The model's surfaces color), else the mesh's
function partColors(
  dataId: DataId,
  { lightViewables, isModel, types }: Readonly<EntrySources>,
): Record<PartId, ColorRGB> {
  const partIds = Object.keys(lightViewables);
  if (!isModel) {
    const { color } = meshLightStyle(dataId);
    return Object.fromEntries(partIds.map((partId) => [partId, color]));
  }
  const colors = componentLightColors(dataId, types);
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

// A model actor draws its corners with the model's points size; its lines stay one pixel wide
function applyModelActorStyle(entry: HybridDbEntry, modelId: DataId): void {
  entry.actor.getProperty().setPointSize(modelLightPointSize(modelId));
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
  const overlay = newPointsOverlay(entry);
  overlay.visible = true;
  overlay.actor.getProperty().setPointSize(property.getPointSize());
  if (points.color) {
    overlay.actor
      .getProperty()
      .setColor(
        points.color.red / RGB_MAX,
        points.color.green / RGB_MAX,
        points.color.blue / RGB_MAX,
      );
    overlay.actor.getProperty().setOpacity(points.color.alpha);
  }
  entry.pointsOverlay = overlay;
  applyEntryVisibility(entry);
}

export { applyMeshActorStyle, applyMeshOverlayStyles, applyModelActorStyle, partColors };
