<script setup lang="ts">
import type { ModelComponentId, ModelId } from "@ogw_front/types/identifiers";
import type {
  ModelPointsComponentType,
  ModelPointsTarget,
} from "@ogw_front/types/props/viewer/generic_model";
import ModelCardTabs from "./ModelCardTabs.vue";
import type { ModelComponentType } from "@ogw_front/types/model";
import ViewerGenericModelComponentPointsOptions from "@ogw_front/components/Viewer/Generic/Model/ComponentPointsOptions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { isNonEmpty } from "@ogw_front/utils/arrays";
import { useBatchStyle } from "@ogw_front/composables/batch_style";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useModelMenuContext } from "@ogw_front/composables/model_menu_context";
import { useModelTabs } from "@ogw_front/composables/model_tabs";

// Corners have no points options: their points are the corners themselves

const POINTS_TYPE_TITLES: Record<ModelPointsComponentType, string> = {
  Surface: "Surfaces Points Options",
  Line: "Lines Points Options",
  Block: "Blocks Points Options",
};
const POINTS_COMPONENT_TYPES: ModelPointsComponentType[] = ["Surface", "Line", "Block"];

function isPointsComponentType(
  type: ModelComponentType | undefined,
): type is ModelPointsComponentType {
  return type !== undefined && type in POINTS_TYPE_TITLES;
}

interface Props {
  viewerId: ViewerId;
  dataId: ModelId;
}
const { viewerId, dataId } = defineProps<Props>();

const dataStore = useDataStore();
const dataStyleStore = useDataStyleStore(viewerId);
const hybridViewerStore = useHybridViewerStore(viewerId);
const { applyBatchStyle } = useBatchStyle(viewerId);

const { modelId, componentId, componentType, collections, targetComponentIds } =
  useModelMenuContext(() => dataId);

const modelPointsVisibility = computed<Visibility>({
  get: () => dataStyleStore.modelPointsRemoteVisibility(modelId.value),
  set: async (newValue) => {
    await applyBatchStyle(modelId.value, (targetId: ModelId) =>
      dataStyleStore.setModelPointsRemoteVisibility(targetId, newValue),
    );
    hybridViewerStore.remoteRender();
  },
});

const pointsComponentType = computed<ModelPointsComponentType | undefined>(() =>
  isPointsComponentType(componentType.value) ? componentType.value : undefined,
);

const allComponentsTargets = ref<ModelPointsTarget[]>([]);
watch(
  modelId,
  async (currentModelId) => {
    const targets = await Promise.all(
      POINTS_COMPONENT_TYPES.map(async (type) => ({
        componentType: type,
        componentIds: await dataStore.getMeshComponentGeodeIds(currentModelId, type),
      })),
    );
    if (modelId.value === currentModelId) {
      allComponentsTargets.value = targets.filter((target): target is ModelPointsTarget =>
        isNonEmpty(target.componentIds),
      );
    }
  },
  { immediate: true },
);

const typeTargets = computed<ModelPointsTarget[]>(() => {
  if (pointsComponentType.value === undefined || !isNonEmpty(targetComponentIds.value)) {
    return [];
  }
  return [{ componentType: pointsComponentType.value, componentIds: targetComponentIds.value }];
});
const typeReferenceId = computed<ModelComponentId | undefined>(() =>
  collections.value ? targetComponentIds.value[0] : undefined,
);

const componentTargets = computed<ModelPointsTarget[]>(() => {
  if (pointsComponentType.value === undefined || componentId.value === undefined) {
    return [];
  }
  return [{ componentType: pointsComponentType.value, componentIds: [componentId.value] }];
});

const { tabs, activeTab } = useModelTabs({
  componentType,
  componentId,
  isTypeSupported: (type) => isPointsComponentType(type),
  hasComponentsOptions: computed(() => allComponentsTargets.value.length > 0),
});
</script>

<template>
  <v-sheet class="model-points-card" color="transparent">
    <ModelCardTabs v-model="activeTab" :tabs="tabs" />

    <div v-show="activeTab === 'model'">
      <VisibilitySwitch
        feature="dataStyle.visibility.points"
        data-testid="modelPointsVisibilitySwitch"
        v-model="modelPointsVisibility"
      />
    </div>

    <div
      v-if="!componentType && !componentId && allComponentsTargets.length > 0"
      v-show="activeTab === 'components'"
      data-testid="modelPointsComponentsOptions"
    >
      <ViewerGenericModelComponentPointsOptions
        :viewer-id="viewerId"
        :modelId="modelId"
        :targets="allComponentsTargets"
      />
    </div>

    <div
      v-if="pointsComponentType"
      v-show="activeTab === 'type'"
      data-testid="modelPointsComponentTypeOptions"
    >
      <ViewerGenericModelComponentPointsOptions
        :viewer-id="viewerId"
        :modelId="modelId"
        :targets="typeTargets"
        :referenceComponentId="typeReferenceId"
      />
    </div>

    <div
      v-if="pointsComponentType && componentId"
      v-show="activeTab === 'component'"
      data-testid="modelPointsComponentOptions"
    >
      <ViewerGenericModelComponentPointsOptions
        :viewer-id="viewerId"
        :modelId="modelId"
        :targets="componentTargets"
        :referenceComponentId="componentId"
      />
    </div>
  </v-sheet>
</template>

<style scoped>
.model-points-card {
  padding-top: 12px;
  overflow-x: hidden;
}
</style>
