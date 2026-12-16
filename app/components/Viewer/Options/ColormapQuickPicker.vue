<script setup lang="ts">
import type {
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  BlockIds,
} from "@geode/opengeodeweb-viewer/schema_types";
import AttributeRangeSelector from "@ogw_front/components/Viewer/Options/AttributeRangeSelector.vue";
import ColorMapList from "@ogw_front/components/Viewer/Options/ColorMapList.vue";
import type { ColorMapPreset } from "@ogw_front/types/props/viewer/options";
import type { Coordinate } from "@ogw_front/types/geometry";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import TimeStepSlider from "@ogw_front/components/Viewer/Options/TimeStepSlider.vue";

import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { getPresetsWithCurrentAtTop } from "@ogw_front/utils/colormap";
import { useGlobalAttributeStyle } from "@ogw_front/composables/global_attribute_style";
import { useModelAttributeStyle } from "@ogw_front/composables/model_attribute_style";

interface Props {
  viewerId: ViewerId;
  dataId: DataId | undefined;
  blockIds: BlockIds | undefined;
  x: Coordinate;
  y: Coordinate;
}
const { viewerId, dataId, blockIds, x, y } = defineProps<Props>();

const show = defineModel<boolean>("show", { default: false });

const dataIdRef = computed<DataId>(() => dataId);
function useAttributeStyle():
  | ReturnType<typeof useGlobalAttributeStyle>
  | ReturnType<typeof useModelAttributeStyle> {
  if (blockIds === undefined) {
    return useGlobalAttributeStyle(viewerId, dataIdRef);
  }
  return useModelAttributeStyle(
    viewerId,
    dataIdRef,
    computed<BlockIds>(() => blockIds),
  );
}

// The parent keys this picker on the picked data: a mesh or a model, so the style is chosen once here
const {
  currentColormap,
  currentRange,
  applyGlobalColormap,
  resetGlobalRange,
  currentTimeSteps,
  currentTimeStep,
  loadTimeSteps,
} = useAttributeStyle(viewerId);

watch(show, async (isShown) => {
  if (isShown) {
    await loadTimeSteps();
  }
});

const minimum = computed<AttributeRangeMinimum>({
  get: () => currentRange.value[0],
  set: (val) => {
    currentRange.value = [val, currentRange.value[1]];
  },
});

const maximum = computed<AttributeRangeMaximum>({
  get: () => currentRange.value[1],
  set: (val) => {
    currentRange.value = [currentRange.value[0], val];
  },
});

const quickColormapPresets = computed<readonly ColorMapPreset[]>(() =>
  getPresetsWithCurrentAtTop(currentColormap.value),
);

async function onQuickColormapSelect(preset: ColorMapPreset): Promise<void> {
  await applyGlobalColormap(preset.Name);
}
</script>

<template>
  <v-menu
    v-model="show"
    :target="[x, y - 80]"
    location="top center"
    :close-on-content-click="false"
    eager
  >
    <ColorMapList
      :presets="quickColormapPresets"
      :selected-preset-name="currentColormap"
      @select="onQuickColormapSelect"
    >
      <v-divider class="my-2"></v-divider>
      <AttributeRangeSelector
        v-model:minimum="minimum"
        v-model:maximum="maximum"
        @reset="resetGlobalRange"
      />
      <TimeStepSlider :time-steps="currentTimeSteps" v-model="currentTimeStep" />
    </ColorMapList>
  </v-menu>
</template>
