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
import type { EntryStyler } from "@ogw_internal/stores/hybrid_viewer/entry_styler";
import { hiddenComponentIds } from "@ogw_internal/stores/data_style/light/model/hidden_components";

// The light entries drawn as the viewer draws the data, from the stored styles
const lightEntryStyler: EntryStyler = {
  // A model component's color (its bounding box takes the model's surfaces color), else the mesh's, opaque since
  // Its actor carries its opacity
  partColors: (dataId, partIds, componentTypes) => {
    if (!componentTypes) {
      const { color } = meshLightStyle(dataId);
      return Object.fromEntries(partIds.map((partId) => [partId, { ...color, alpha: 1 }]));
    }
    const colors = componentLightColors(dataId, componentTypes);
    const boxColor = modelBoxLightColor(dataId);
    return Object.fromEntries(partIds.map((partId) => [partId, colors[partId] ?? boxColor]));
  },
  meshStyle: meshLightStyle,
  meshOverlayStyles,
  modelStyle: (modelId) => ({
    pointSize: modelLightPointSize(modelId),
    edges: modelLightEdges(modelId),
    pointsVisibility: modelLightPointsVisibility(modelId),
  }),
  hiddenComponentIds,
};

export { lightEntryStyler };
