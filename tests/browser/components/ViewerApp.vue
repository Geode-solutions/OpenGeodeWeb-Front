<script setup lang="ts">
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import MicroservicesBusyIndicator from "@ogw_front/components/MicroservicesBusyIndicator.vue";
import ViewerHostUi from "@ogw_front/components/Viewers/ViewerHostUi.vue";
import ViewersLayout from "@ogw_front/components/Viewers/ViewersLayout.vue";
import ViewersLayoutSwitcher from "@ogw_front/components/Viewers/ViewersLayoutSwitcher.vue";

interface Props {
  layoutSwitcher?: boolean;
}

const { layoutSwitcher = false } = defineProps<Props>();
</script>

<template>
  <v-app data-testid="ogwApp">
    <v-main>
      <ViewersLayout>
        <template #ui="{ viewerId }">
          <ViewerHostUi :viewer-id="viewerId" />
        </template>
      </ViewersLayout>
      <!-- Where an app puts it in its bar: above the viewers, clear of their tree views and tool bars -->
      <ViewersLayoutSwitcher v-if="layoutSwitcher" class="viewers-layout-switcher" />
    </v-main>
    <MicroservicesBusyIndicator />
    <FeedBackSnackers />
  </v-app>
</template>

<style scoped>
.viewers-layout-switcher {
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 20;
}
.v-app,
.v-main {
  height: 100vh;
  max-height: 100vh;
  overflow: hidden;
}
</style>
