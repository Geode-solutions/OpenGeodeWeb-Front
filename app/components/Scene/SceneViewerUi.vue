<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef } from "vue";
import ViewerUI from "@ogw_front/components/Viewer/Ui.vue";
import { useEventListener } from "@vueuse/core";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useViewerContextMenu } from "@ogw_front/composables/viewer_context_menu";
import { useViewerId } from "@ogw_front/composables/viewer_id";

// The viewer UI of a viewer, with its circular menu: the right click on the viewer opens it for this viewer only
const viewerId = useViewerId();
const menuStore = useMenuStore();
const { display_menu } = storeToRefs(menuStore);
const anchor = useTemplateRef<HTMLElement>("anchor");
const viewerUI = useTemplateRef("viewerUI");
const viewerElement = shallowRef<HTMLElement | undefined>();

const { containerWidth, containerHeight, openTreeMenu, openViewerMenu } = useViewerContextMenu(
  viewerElement,
  viewerUI,
  viewerId,
);

onMounted(() => {
  viewerElement.value = anchor.value?.closest<HTMLElement>("[data-viewer-id]") ?? undefined;
});

useEventListener(viewerElement, "contextmenu", async (event: MouseEvent) => {
  event.preventDefault();
  await openViewerMenu(event);
});
</script>

<template>
  <div ref="anchor" class="scene-viewer-ui">
    <ViewerUI
      ref="viewerUI"
      class="viewer-ui-layer"
      :display-menu="display_menu"
      :container-width="containerWidth"
      :container-height="containerHeight"
      @show-menu="openTreeMenu"
    />
  </div>
</template>

<style scoped>
/* The wrapper takes no space: the overlays keep their place in the viewer */
.scene-viewer-ui {
  display: contents;
}
:deep(.viewer-ui-layer),
:deep(.viewer-ui-layer .v-navigation-drawer) {
  z-index: 5 !important;
}
</style>
