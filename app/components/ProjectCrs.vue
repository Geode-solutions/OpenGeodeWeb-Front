<script setup lang="ts">
import { formatCrs, formatCrsCode } from "@ogw_front/utils/crs";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import type { Label } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

// The viewer under the button
const { viewerId } = defineProps<{ viewerId: ViewerId }>();

const crsStore = useCrsStore();
const dataStyleStore = useDataStyleStore(viewerId);
const label = computed<Label>(() =>
  crsStore.projectCrs
    ? `CRS: ${formatCrsCode(crsStore.projectCrs)} · ${crsStore.projectCrs.name}`
    : "No CRS",
);

// Like the labels of the viewer, readable on its background
const textColor = computed(() => {
  const { red, green, blue } = dataStyleStore.sceneStyle.text.color;
  return `rgb(${red}, ${green}, ${blue})`;
});
</script>

<template>
  <!-- Under the XYZ axes, drawn by the viewer in the bottom right corner -->
  <v-btn
    data-testid="projectCrs"
    class="project-crs text-none"
    size="small"
    variant="tonal"
    :style="{ color: textColor }"
    prepend-icon="ph-globe-hemisphere-west"
    :disabled="!crsStore.crsEditEnabled"
    @click="crsStore.requestProjectCrsEdit()"
  >
    <span class="text-truncate">{{ label }}</span>
    <FeatureTooltip
      feature="view.projectCrs"
      icon="ph-globe-hemisphere-west"
      :detail="formatCrs(crsStore.projectCrs)"
    />
  </v-btn>
</template>

<style scoped>
.project-crs {
  position: absolute;
  right: 16px;
  bottom: 12px;
  z-index: 1;
  max-width: 360px;
}
</style>
