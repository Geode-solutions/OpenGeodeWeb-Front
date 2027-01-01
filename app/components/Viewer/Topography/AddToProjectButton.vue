<script setup lang="ts">
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import { useTopographyStore } from "@ogw_front/stores/topography";

// Only for what is shown: the button keeps it
const topographyStore = useTopographyStore();
</script>

<template>
  <v-btn
    v-if="topographyStore.shownSurface"
    data-testid="addTopographyToProjectButton"
    icon
    size="medium"
    style="height: 23px; width: 23px"
    class="ml-2"
    variant="text"
    :loading="topographyStore.adding"
    :aria-label="$t('onlineData.addToProject')"
    @click.stop="topographyStore.addToProject()"
  >
    <v-icon size="18">ph-plus</v-icon>
    <InfoTooltip :text="$t('onlineData.addToProject')" location="top" />
  </v-btn>
</template>
