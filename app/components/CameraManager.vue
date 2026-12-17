<script setup lang="ts">
import List from "@ogw_front/components/CameraManager/List.vue";
import type { Pixels } from "@ogw_front/types/ui";
import Saver from "@ogw_front/components/CameraManager/Saver.vue";
import ToolPanel from "@ogw_front/components/ToolPanel.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

const DEFAULT_PANEL_WIDTH = 260;

interface Emits {
  close: [];
}
const emit = defineEmits<Emits>();

interface Props {
  viewerId: ViewerId;
  showDialog: boolean;
  width?: Pixels;
  escapeFunction?: () => void;
}
const {
  viewerId,
  showDialog,
  width = DEFAULT_PANEL_WIDTH,
  escapeFunction = undefined,
} = defineProps<Props>();

function handleClose(): void {
  if (escapeFunction) {
    escapeFunction();
  } else {
    emit("close");
  }
}

const show = computed<boolean>({
  get: () => showDialog,
  set: (val) => {
    if (!val) {
      handleClose();
    }
  },
});
</script>

<template>
  <ToolPanel v-model="show" title="Camera Positions" :width="width" :escapeFunction="handleClose">
    <v-card-text class="pa-0">
      <Saver :viewer-id="viewerId" />
      <v-divider />
      <List :viewer-id="viewerId" />
    </v-card-text>

    <template #actions>
      <v-card-actions class="justify-center pb-3 pt-0" style="gap: 8px">
        <v-btn
          variant="text"
          size="small"
          class="text-caption text-none"
          data-testid="closeCameraManagerButton"
          @click="handleClose"
        >
          Close
        </v-btn>
      </v-card-actions>
    </template>
  </ToolPanel>
</template>

<style scoped>
:deep(.v-card-title) {
  font-size: 0.95rem !important;
  font-weight: bold !important;
  padding: 10px 14px 6px 14px !important;
}
</style>
