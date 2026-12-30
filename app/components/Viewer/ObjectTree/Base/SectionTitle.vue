<script setup lang="ts">
import {
  MODEL_TREE_SECTION_ICONS,
  type ModelTreeSection,
} from "@ogw_front/utils/model_tree_sections";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { Title } from "@ogw_front/types/ui";

// The title of a part of a model tree, over the rows it folds
interface Props {
  section: ModelTreeSection;
  title: Title;
}
const { section, title } = defineProps<Props>();
</script>

<template>
  <div
    :data-testid="`modelTreeSection-${section}`"
    class="model-tree-section d-flex align-center text-body-2 font-weight-bold text-no-wrap"
  >
    <v-icon size="20" class="me-2">{{ MODEL_TREE_SECTION_ICONS[section] }}</v-icon>
    {{ title }}
    <FeatureTooltip
      v-if="section === 'physicalProperties'"
      feature="objectTree.physicalProperties"
      icon="ph-flask"
      repeated
      location="top"
    />
  </div>
</template>
