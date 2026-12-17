<script setup lang="ts">
import { onMounted, shallowRef, useTemplateRef } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import ViewerUI from "@ogw_front/components/Viewer/Ui.vue";
import { useEventListener } from "@vueuse/core";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useViewerContextMenu } from "@ogw_front/composables/viewer_context_menu";

interface Props {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<Props>();

// The UI of a viewer, with its circular menu: the right click on it opens the menu for this viewer only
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
  <div ref="anchor" class="viewer-host-ui">
    <ViewerUI
      ref="viewerUI"
      :viewer-id="viewerId"
      :display-menu="display_menu"
      :container-width="containerWidth"
      :container-height="containerHeight"
      @show-menu="openTreeMenu"
    />
  </div>
</template>

<style scoped>
/* The wrapper takes no space: the overlays keep their place in the viewer */
.viewer-host-ui {
  display: contents;
}
</style>
