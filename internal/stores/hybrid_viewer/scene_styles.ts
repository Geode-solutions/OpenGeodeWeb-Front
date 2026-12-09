import type {
  ColorRGBA,
  EdgeWidth,
  Opacity,
  PointSize,
} from "@geode/opengeodeweb-viewer/schema_types";
import type { HybridDbEntry, PartId } from "./vtk_types";
import { requireRenderWindow, useHybridViewerCore } from "./core";
import { rgbOf, toUnitRgb } from "@ogw_front/utils/rgb";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import { refreshEntryStyles } from "./entry_styles";
import { setPartsColors } from "./parts";
import { useHybridDb } from "./hybrid_db";

// The styles the viewer applies follow in the light view

// Applies a style to the entry of a data, then renders; data out of the light view are ignored
function restyleEntry(dataId: DataId, apply: (entry: HybridDbEntry) => void): void {
  const entry = useHybridDb()[dataId];
  if (!entry) {
    return;
  }
  apply(entry);
  const { genericRenderWindow } = useHybridViewerCore();
  requireRenderWindow(genericRenderWindow).getRenderWindow().render();
}

// The entry of a data takes its stored styles again, e.g. once its attribute coloring changed
function restyleItem(dataId: DataId): void {
  restyleEntry(dataId, (entry) => {
    refreshEntryStyles(entry, dataId);
  });
}

// Every entry takes its stored styles again, e.g. once a project is loaded; renders once
function restyleItems(): void {
  const hybridDb = useHybridDb();
  const dataIds = Object.keys(hybridDb);
  for (const dataId of dataIds) {
    const entry = hybridDb[dataId];
    if (entry) {
      refreshEntryStyles(entry, dataId);
    }
  }
  const { genericRenderWindow } = useHybridViewerCore();
  if (dataIds.length > 0 && genericRenderWindow.value) {
    genericRenderWindow.value.getRenderWindow().render();
  }
}

// Every component recolored at once renders once; the light view draws opaque models: the alpha is dropped
function setComponentsColors(modelId: DataId, colors: Readonly<Record<PartId, ColorRGBA>>): void {
  restyleEntry(modelId, (entry) => {
    setPartsColors(
      entry,
      Object.fromEntries(
        Object.entries(colors).map(([componentId, color]) => [componentId, rgbOf(color)]),
      ),
    );
  });
}

// The alpha of a mesh color is its opacity
function setMeshColor(meshId: DataId, color: ColorRGBA): void {
  restyleEntry(meshId, (entry) => {
    setPartsColors(entry, { [meshId]: rgbOf(color) });
    entry.actor.getProperty().setOpacity(color.alpha);
  });
}

function setOpacity(dataId: DataId, opacity: Opacity): void {
  restyleEntry(dataId, (entry) => {
    entry.actor.getProperty().setOpacity(opacity);
  });
}

// A mesh's points size, or a model's, which the viewer gives its corners; also the size of a points overlay
function setPointSize(dataId: DataId, size: PointSize): void {
  restyleEntry(dataId, (entry) => {
    entry.actor.getProperty().setPointSize(size);
    entry.pointsOverlay?.actor.getProperty().setPointSize(size);
  });
}

function setLineWidth(dataId: DataId, width: EdgeWidth): void {
  restyleEntry(dataId, (entry) => {
    entry.actor.getProperty().setLineWidth(width);
  });
}

// The edges drawn over the polygons of the light actor, opaque
function setEdgesColor(dataId: DataId, color: ColorRGBA): void {
  restyleEntry(dataId, (entry) => {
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
