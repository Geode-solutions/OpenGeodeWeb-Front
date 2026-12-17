import type { ColorRGBA, Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import type { MaybeRefOrGetter, WritableComputedRef } from "vue";
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type { ColoringType } from "@ogw_front/types/attribute";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useBatchStyleModel } from "@ogw_front/composables/batch_style_model";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

interface ModelStyle {
  modelVisibility: WritableComputedRef<Visibility | undefined>;
  modelComponentsVisibility: WritableComputedRef<Visibility | undefined>;
  modelComponentsColor: WritableComputedRef<ColorRGBA | undefined>;
  modelComponentsActiveColoring: WritableComputedRef<ColoringType | undefined>;
}

// The style of a whole model, applied to the batch of the model then rendered
export function useRemoteModelStyle(
  viewerId: ViewerId,
  modelId: MaybeRefOrGetter<ModelId>,
): ModelStyle {
  const dataStyleStore = useDataStyleStore(viewerId);

  function visibleComponents(targetId: ModelId): ModelComponentId[] {
    return dataStyleStore.visibleMeshComponents(targetId).value;
  }

  function activeColoring(targetId: ModelId): ColoringType | undefined {
    const coloring = dataStyleStore.getModelRemoteActiveColoring(targetId);
    return typeof coloring === "string" ? coloring : undefined;
  }

  const modelVisibility = useBatchStyleModel<Visibility>(
    viewerId,
    modelId,
    dataStyleStore.modelRemoteVisibility,
    dataStyleStore.setModelRemoteVisibility,
  );

  // Visible when every component of the model is
  const modelComponentsVisibility = useBatchStyleModel<Visibility>(
    viewerId,
    modelId,
    dataStyleStore.modelComponentsRemoteVisibility,
    dataStyleStore.setModelRemoteAllComponentsVisibility,
  );

  const modelComponentsColor = useBatchStyleModel<ColorRGBA>(
    viewerId,
    modelId,
    dataStyleStore.getModelRemoteColor,
    async (targetId, color) => {
      await dataStyleStore.mutateStyle(targetId, { coloring: { constant: color } });
      await dataStyleStore.setModelComponentsRemoteColor(
        targetId,
        visibleComponents(targetId),
        color,
        activeColoring(targetId),
      );
    },
  );

  const modelComponentsActiveColoring = useBatchStyleModel<ColoringType>(
    viewerId,
    modelId,
    activeColoring,
    async (targetId, coloringType) => {
      await dataStyleStore.mutateStyle(targetId, { coloring: { active: coloringType } });
      await dataStyleStore.setModelComponentsRemoteColor(
        targetId,
        visibleComponents(targetId),
        dataStyleStore.getModelRemoteColor(targetId),
        coloringType,
      );
    },
  );

  return {
    modelVisibility,
    modelComponentsVisibility,
    modelComponentsColor,
    modelComponentsActiveColoring,
  };
}
