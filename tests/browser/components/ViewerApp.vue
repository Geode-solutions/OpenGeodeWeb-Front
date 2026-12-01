<script setup lang="ts">
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import MicroservicesBusyIndicator from "@ogw_front/components/MicroservicesBusyIndicator.vue";
import SceneViewerUi from "@ogw_front/components/Scene/SceneViewerUi.vue";
import ScenesLayout from "@ogw_front/components/Scene/ScenesLayout.vue";
</script>

<template>
  <v-app data-testid="ogwApp">
    <v-main>
      <ScenesLayout>
        <template #ui>
          <SceneViewerUi />
        </template>
      </ScenesLayout>
    </v-main>
    <MicroservicesBusyIndicator />
    <FeedBackSnackers />
  </v-app>
</template>

<style scoped>
.v-app,
.v-main {
  height: 100vh;
  max-height: 100vh;
  overflow: hidden;
}
</style>
