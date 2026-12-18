<script setup lang="ts">
import type { CameraOptions } from "@ogw_internal/stores/hybrid_viewer/vtk_types.js";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useCameraManagerStore } from "@ogw_front/stores/camera_manager";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";

interface Props {
  viewerId: ViewerId;
}
const { viewerId } = defineProps<Props>();

const cameraManagerStore = useCameraManagerStore();
const hybridViewerStore = useHybridViewerStore(viewerId);

const newPositionName = ref<string>("");

async function saveCurrentPosition(): void {
  if (!newPositionName.value) {
    return;
  }
  await cameraManagerStore.saveCameraPosition(
    newPositionName.value,
    // HybridViewerStore.camera_options is a loosely-typed reactive object (it's
    // Populated dynamically from the viewer's camera state), but is always a
    // CameraOptions shape at runtime once the viewer has synced a camera.
    toRaw(hybridViewerStore.camera_options) as unknown as CameraOptions,
  );
  newPositionName.value = "";
}
</script>

<template>
  <v-container class="pa-3 pb-1 bg-surface-variant-lighten-5">
    <v-row density="compact">
      <v-col cols="12">
        <v-text-field
          v-model="newPositionName"
          label="Position Name"
          placeholder="e.g. Front View"
          data-testid="cameraPositionNameInput"
          density="compact"
          variant="outlined"
          hide-details
          class="mb-2 text-caption"
        ></v-text-field>
      </v-col>
      <v-col cols="12" class="d-flex align-center">
        <v-btn
          color="primary"
          variant="elevated"
          block
          size="small"
          data-testid="saveCameraPositionButton"
          :disabled="!newPositionName"
          @click="saveCurrentPosition"
          height="32"
          class="text-caption font-weight-bold"
        >
          Save
        </v-btn>
      </v-col>
    </v-row>
  </v-container>
</template>
