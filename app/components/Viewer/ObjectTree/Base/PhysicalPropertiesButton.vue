<script setup lang="ts">
import type { CssColor, Title } from "@ogw_front/types/ui";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import type { ModelId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { physicalPropertiesViewId } from "@ogw_front/utils/treeview";
import { useDataStore } from "@ogw_front/stores/data";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

interface Props {
  viewerId: ViewerId;
  // The row of the model in the objects tree
  model: { id: ModelId; title?: Title; geode_object_type?: GeodeObjectType };
}
const { viewerId, model } = defineProps<Props>();
const modelId = model.id;

const dataStore = useDataStore();
const treeviewStore = useTreeviewStore(viewerId);
const physicalProperties = dataStore.refPhysicalProperties(modelId);

// Shown only for a model carrying physical properties
const hasPhysicalProperties = computed<boolean>(() => (physicalProperties.value?.length ?? 0) > 0);
// The color of its opened tree, the one of the model
const treeColor = computed<CssColor | undefined>(() =>
  treeviewStore.viewColor(physicalPropertiesViewId(modelId)),
);
</script>

<template>
  <v-btn
    v-if="hasPhysicalProperties"
    data-testid="physicalPropertiesButton"
    icon
    size="medium"
    style="height: 23px; width: 23px"
    class="ml-2"
    :variant="treeColor ? 'tonal' : 'text'"
    :color="treeColor"
    @click.stop="
      treeviewStore.displayPhysicalPropertiesTree(modelId, model.title, model.geode_object_type)
    "
  >
    <v-icon size="18">ph-flask</v-icon>
    <FeatureTooltip
      feature="objectTree.physicalProperties"
      icon="ph-flask"
      repeated
      location="top"
    />
  </v-btn>
</template>
