import type { HybridDbEntry, PartId } from "./vtk_types";
import {
  componentLightColors,
  modelBoxLightColor,
  modelLightPointSize,
} from "@ogw_internal/stores/data_style/light/model/light_colors";
import type { ColorRGB } from "@geode/opengeodeweb-viewer/schema_types";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { EntrySources } from "./detail";
import { meshLightStyle } from "@ogw_internal/stores/data_style/light/mesh/light_style";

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

export { applyMeshActorStyle, applyModelActorStyle, partColors };
