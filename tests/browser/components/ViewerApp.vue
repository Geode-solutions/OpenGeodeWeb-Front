<script setup lang="ts">
import FeedBackSnackers from "@ogw_front/components/FeedBack/Snackers.vue";
import MicroservicesBusyIndicator from "@ogw_front/components/MicroservicesBusyIndicator.vue";
import ViewerHostUi from "@ogw_front/components/Viewers/ViewerHostUi.vue";
import ViewersLayout from "@ogw_front/components/Viewers/ViewersLayout.vue";
</script>

<template>
  <v-app data-testid="ogwApp">
    <v-main>
      <ViewersLayout>
        <template #ui>
          <ViewerHostUi />
        </template>
      </ViewersLayout>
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
