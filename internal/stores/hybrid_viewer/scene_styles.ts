import type {
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDbEntry, PartId } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { refreshEntryStyles } from "./entry_styles";
import { setPartsColors } from "./parts";
import { toUnitRgb } from "@ogw_front/utils/rgb";
import { useHybridDb } from "./hybrid_db";

// The styles the viewer applies follow in the light view

// Applies a style to the entry of a data, then renders; data out of the light view are ignored
function restyleEntry(
  viewerId: ViewerId,
  dataId: DataId,
  apply: (entry: HybridDbEntry) => void,
): void {
  const entry = useHybridDb(viewerId)[dataId];
  if (!entry) {
    return;
  }
  apply(entry);
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
}

// The entry of a data takes its stored styles again, e.g. once its attribute coloring changed
function restyleItem(viewerId: ViewerId, dataId: DataId): void {
  restyleEntry(viewerId, dataId, (entry) => {
    refreshEntryStyles(viewerId, entry, dataId);
  });
}

// Every entry takes its stored styles again, e.g. once a project is loaded; renders once
function restyleItems(viewerId: ViewerId): void {
  const hybridDb = useHybridDb(viewerId);
  const dataIds = Object.keys(hybridDb);
  for (const dataId of dataIds) {
    const entry = hybridDb[dataId];
    if (entry) {
      refreshEntryStyles(viewerId, entry, dataId);
    }
  }
  const { genericRenderWindow } = useHybridViewerCore(viewerId);
  if (dataIds.length > 0 && genericRenderWindow.value) {
    genericRenderWindow.value.getRenderWindow().render();
  }
}

// Every component recolored at once renders once; the alpha of a component color is its opacity
function setComponentsColors(
  viewerId: ViewerId,
  modelId: DataId,
  colors: Readonly<Record<PartId, ColorRGBA>>,
): void {
  restyleEntry(viewerId, modelId, (entry) => {
    setPartsColors(entry, colors);
  });
}

// The alpha of a mesh color is its opacity, carried by its actor: its cells stay opaque
function setMeshColor(viewerId: ViewerId, meshId: DataId, color: ColorRGBA): void {
  restyleEntry(viewerId, meshId, (entry) => {
    setPartsColors(entry, { [meshId]: { ...color, alpha: 1 } });
    entry.actor.getProperty().setOpacity(color.alpha);
  });
}

function setOpacity(viewerId: ViewerId, dataId: DataId, opacity: Opacity): void {
  restyleEntry(viewerId, dataId, (entry) => {
    entry.actor.getProperty().setOpacity(opacity);
  });
}

// A mesh's points size, or a model's, which the viewer gives its corners; also the size of a points overlay
function setPointSize(viewerId: ViewerId, dataId: DataId, size: PointSize): void {
  restyleEntry(viewerId, dataId, (entry) => {
    entry.actor.getProperty().setPointSize(size);
    entry.pointsOverlay?.actor.getProperty().setPointSize(size);
  });
}

function setLineWidth(viewerId: ViewerId, dataId: DataId, width: EdgeWidth): void {
  restyleEntry(viewerId, dataId, (entry) => {
    entry.actor.getProperty().setLineWidth(width);
  });
}

// The edges drawn over the polygons of the light actor, opaque
function setEdgesColor(viewerId: ViewerId, dataId: DataId, color: ColorRGBA): void {
  restyleEntry(viewerId, dataId, (entry) => {
    entry.actor.getProperty().setEdgeColor(...toUnitRgb(color));
  });
}

export {
  restyleEntry,
  restyleItem,
  restyleItems,
  setComponentsColors,
  setEdgesColor,
  setLineWidth,
  setMeshColor,
  setOpacity,
  setPointSize,
};
