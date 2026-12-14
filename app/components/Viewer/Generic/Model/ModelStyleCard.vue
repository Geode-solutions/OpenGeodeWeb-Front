<script setup lang="ts">
import BlocksOptions from "./BlocksOptions.vue";
import CornersOptions from "./CornersOptions.vue";
import LinesOptions from "./LinesOptions.vue";
import ModelCardTabs from "./ModelCardTabs.vue";
import type { ModelId } from "@ogw_front/types/identifiers";
import SurfacesOptions from "./SurfacesOptions.vue";
import ViewerOptionsColoringTypeSelector from "@ogw_front/components/Viewer/Options/ColoringTypeSelector.vue";
import VisibilitySwitch from "@ogw_front/components/Viewer/Options/VisibilitySwitch.vue";
import { isNonEmpty } from "@ogw_front/utils/arrays";
import { useModelMenuContext } from "@ogw_front/composables/model_menu_context";
import { useModelTabs } from "@ogw_front/composables/model_tabs";
import { useRemoteModelStyle } from "@ogw_front/composables/model_style";
import { useViewerId } from "@ogw_front/composables/viewer_id";

const viewerId = useViewerId();

interface Props {
  dataId: ModelId;
}
const { dataId } = defineProps<Props>();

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
    <ModelCardTabs v-model="activeTab" :tabs="tabs" />

    <div v-show="activeTab === 'model'">
      <VisibilitySwitch data-testid="modelStyleVisibilitySwitch" v-model="modelVisibility" />
    </div>

    <div v-if="!componentType && !componentId" v-show="activeTab === 'components'">
      <VisibilitySwitch
        data-testid="modelComponentsVisibilitySwitch"
        v-model="modelComponentsVisibility"
      />
      <ViewerOptionsColoringTypeSelector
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
        :modelId="modelId"
        :blockGeodeId="componentId"
        :targetBlockGeodeIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <SurfacesOptions
        v-else-if="componentType === 'Surface'"
        :modelId="modelId"
        :surfaceId="componentId"
        :targetSurfaceIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <LinesOptions
        v-else-if="componentType === 'Line'"
        :modelId="modelId"
        :lineId="componentId"
        :targetLineIds="targetComponentIds"
        :collections="collections"
        :activeTab="activeTab"
      />
      <CornersOptions
        v-else-if="componentType === 'Corner'"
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
