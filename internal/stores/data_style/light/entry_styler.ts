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
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { hiddenComponentIds } from "@ogw_internal/stores/data_style/light/model/hidden_components";

// The light entries of a viewer drawn as the viewer draws the data, from the stored styles of that viewer
function lightEntryStyler(viewerId: ViewerId): EntryStyler {
  const styler: EntryStyler = {
    // A model component's color (its bounding box takes the model's surfaces color), else the mesh's, opaque since
    // Its actor carries its opacity
    partColors: (dataId, partIds, componentTypes) => {
      if (!componentTypes) {
        const { color } = meshLightStyle(viewerId, dataId);
        return Object.fromEntries(partIds.map((partId) => [partId, { ...color, alpha: 1 }]));
      }
      const colors = componentLightColors(viewerId, dataId, componentTypes);
      const boxColor = modelBoxLightColor(viewerId, dataId);
      return Object.fromEntries(partIds.map((partId) => [partId, colors[partId] ?? boxColor]));
    },
    meshStyle: (meshId) => meshLightStyle(viewerId, meshId),
    meshOverlayStyles: (meshId) => meshOverlayStyles(viewerId, meshId),
    modelStyle: (modelId) => ({
      pointSize: modelLightPointSize(viewerId, modelId),
      edges: modelLightEdges(viewerId, modelId),
      pointsVisibility: modelLightPointsVisibility(viewerId, modelId),
    }),
    hiddenComponentIds: async (modelId) => {
      const hidden = await hiddenComponentIds(viewerId, modelId);
      return hidden;
    },
  };
  return styler;
}

export { lightEntryStyler };
