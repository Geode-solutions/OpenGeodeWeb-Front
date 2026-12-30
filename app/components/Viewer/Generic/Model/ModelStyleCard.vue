<script setup lang="ts">
import BlocksOptions from "./BlocksOptions.vue";
import CornersOptions from "./CornersOptions.vue";
import LinesOptions from "./LinesOptions.vue";
import ModelCardTabs from "./ModelCardTabs.vue";
import type { ModelId } from "@ogw_front/types/identifiers";
import { PANEL_FEATURES } from "#build/features";
import SurfacesOptions from "./SurfacesOptions.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { isNonEmpty } from "@ogw_front/utils/arrays";
import { useModelMenuContext } from "@ogw_front/composables/model_menu_context";
import { useModelTabs } from "@ogw_front/composables/model_tabs";
import { useRemoteModelStyle } from "@ogw_front/composables/model_style";

interface Props {
  viewerId: ViewerId;
  dataId: ModelId;
}
const { viewerId, dataId } = defineProps<Props>();

const { modelId, componentId, componentType, collections, targetComponentIds } =
  useModelMenuContext(() => dataId);

const { tabs, activeTab } = useModelTabs({
  componentType,
  componentId,
});

const {
  modelVisibility,
  modelComponentsVisibility,
  modelComponentsColor,
  modelComponentsActiveColoring,
} = useRemoteModelStyle(viewerId, modelId);
</script>

<template>
  <v-sheet class="model-style-card" color="transparent">
    <ModelCardTabs v-model="activeTab" :tabs="tabs" :features="PANEL_FEATURES.modelStyle" />

    <div v-show="activeTab === 'model'">
      <VisibilitySwitch
        feature="dataStyle.visibility.model"
        data-testid="modelStyleVisibilitySwitch"
        v-model="modelVisibility"
      />
    </div>

    <div v-if="!componentType && !componentId" v-show="activeTab === 'components'">
      <VisibilitySwitch
        feature="dataStyle.visibility.model"
        data-testid="modelComponentsVisibilitySwitch"
        v-model="modelComponentsVisibility"
      />
      <ViewerOptionsColoringTypeSelector
        feature="dataStyle.coloring"
        :data-id="modelId"
        v-model:coloring_style_key="modelComponentsActiveColoring"
        v-model:color="modelComponentsColor"
        :capabilities="{ color: { available: true } }"
        :allowRandom="true"
      />
    </div>

    <template v-if="isNonEmpty(targetComponentIds)">
      <BlocksOptions
        v-if="componentType === 'Block'"
        :viewer-id="viewerId"
        :modelId="modelId"
        :blockGeodeId="componentId"
        :targetBlockGeodeIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <SurfacesOptions
        v-else-if="componentType === 'Surface'"
        :viewer-id="viewerId"
        :modelId="modelId"
        :surfaceId="componentId"
        :targetSurfaceIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <LinesOptions
        v-else-if="componentType === 'Line'"
        :viewer-id="viewerId"
        :modelId="modelId"
        :lineId="componentId"
        :targetLineIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <CornersOptions
        v-else-if="componentType === 'Corner'"
        :viewer-id="viewerId"
        :modelId="modelId"
        :cornerId="componentId"
        :targetCornerIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
    </template>
  </v-sheet>
</template>

<style scoped>
.model-style-card {
  padding-top: 12px;
  overflow-x: hidden;
}

:deep(.v-field) {
  min-height: 30px !important;
  height: 30px !important;
  border-radius: 6px !important;
}

:deep(.v-field__input) {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  min-height: 30px !important;
  height: 30px !important;
  font-size: 0.95rem !important;
  align-items: center;
}

:deep(.v-field__append-inner) {
  align-items: center;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 30px !important;
}

:deep(.v-field__append-inner .v-icon) {
  font-size: 16px !important;
}

:deep(.v-field-label) {
  font-size: 0.75rem !important;
  top: 6px !important;
}

:deep(.v-field-label--floating) {
  top: -8px !important;
  font-size: 0.7rem !important;
}
</style>
