<script setup lang="ts">
import { useElementSize, useWindowSize } from "@vueuse/core";

import ColormapQuickPicker from "@ogw_front/components/Viewer/Options/ColormapQuickPicker.vue";
import { Status } from "@ogw_front/utils/status";
import ViewToolbar from "@ogw_front/components/ViewToolbar.vue";

import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useDataStore } from "@ogw_front/stores/data";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useQuickColormap } from "@ogw_front/composables/use_quick_colormap";
import { useViewerStore } from "@ogw_front/stores/viewer";
import { newInstance as vtkRemoteView } from "@kitware/vtk.js/Rendering/Misc/RemoteView";

interface Props {
  viewerId: ViewerId;
  viewId?: string;
}
const { viewerId, viewId = "-1" } = defineProps<Props>();

const viewerStore = useViewerStore();
const menuStore = useMenuStore();
const dataStore = useDataStore();
const viewer = useTemplateRef("viewer");
const { width, height } = useElementSize(viewer);

const { width: windowWidth, height: windowHeight } = useWindowSize();

const { pickColormap, quickColormap } = useQuickColormap(viewerId);

async function get_x_y(event: PointerEvent): Promise<void> {
  const { offsetX, offsetY, clientX, clientY } = event;
  if (viewerStore.picking_mode === true) {
    viewerStore.set_picked_point(viewerId, offsetX, offsetY);
  } else {
    await pickColormap(offsetX, offsetY, clientX, clientY);
  }
}

const connected = ref<boolean>(false);
const view = vtkRemoteView({
  rpcWheelEvent: "viewport.mouse.zoom.wheel",
});

if (location.hostname.split(".")[0] === "localhost") {
  view.setInteractiveRatio(1);
}

function resize(): void {
  if (view) {
    view.getCanvasView().setSize(0, 0);
    view.resize();
  }
}

watch([windowWidth, windowHeight], () => {
  resize();
});

watch(
  () => viewerStore.picking_mode,
  (value) => {
    const cursor = value ? "crosshair" : "pointer";
    view.getCanvasView().setCursor(cursor);
  },
);

watch([width, height], ([new_width, new_height]) => {
  viewerStore.set_view_size(viewerId, Math.round(new_width), Math.round(new_height));
  resize();
});

function connect(): void {
  if (viewerStore.status !== Status.CONNECTED) {
    return;
  }
  const session = viewerStore.client.getConnection().getSession();
  view.setSession(session);
  // Pre-existing bug fixed: `props` was never defined here (props were destructured
  // Directly from defineProps above), so this threw a ReferenceError whenever
  // Connect() ran. `viewId` is the same (reactive) destructured prop value.
  view.setViewId(viewId);
  connected.value = true;
  view.render();
}

watch(
  () => viewerStore.client,
  () => {
    connect();
  },
);

watch(
  () => viewId,
  (id) => {
    if (connected.value) {
      view.setViewId(id);
      view.render();
    }
  },
);

onMounted(async () => {
  if (import.meta.client) {
    window.addEventListener("resize", resize);
    await nextTick();
    if (viewer.value) {
      view.setContainer(viewer.value.$el);
    }
    connect();
    resize();
  }
});
</script>

<template>
  <ClientOnly>
    <div style="position: relative; width: 100%; height: 100%">
      <ColormapQuickPicker
        :key="quickColormap.data_id"
        v-model:show="quickColormap.show"
        :viewer-id="viewerId"
        :x="quickColormap.x"
        :y="quickColormap.y"
        :data-id="quickColormap.data_id"
        :block-ids="quickColormap.block_ids"
      />
      <ViewToolbar :viewer-id="viewerId" />
      <slot name="ui"></slot>
      <v-col
        ref="viewer"
        style="overflow: hidden; position: relative; height: 100%; width: 100%"
        z-index="0"
        class="pa-0"
        @pointerup.capture="get_x_y"
        @keydown.esc="viewerStore.toggle_picking_mode(false)"
      />
    </div>
  </ClientOnly>
</template>

<style scoped>
.list {
  position: absolute;
  z-index: 1;
  left: 0;
  top: 0;
  background-color: transparent;
  border-radius: 16px;
}

:deep(img) {
  -webkit-user-drag: none;
  -khtml-user-drag: none;
  -moz-user-drag: none;
  -o-user-drag: none;
  user-drag: none;
  user-select: none;
  -moz-user-select: none;
  -webkit-user-select: none;
  -ms-user-select: none;
}
</style>
