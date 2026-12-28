<script setup lang="ts">
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";

interface Emits {
  focus: [];
}
const emit = defineEmits<Emits>();
</script>

<template>
  <!-- On the row of an object: moves the camera to it -->
  <v-btn icon size="medium" variant="text" @click.stop="emit('focus')">
    <v-icon icon="ph-target" />
    <FeatureTooltip feature="objectTree.focus" icon="ph-target" repeated location="top" />
  </v-btn>
</template>
