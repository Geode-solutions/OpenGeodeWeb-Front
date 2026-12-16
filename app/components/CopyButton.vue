<script setup lang="ts">
import type { DisplayText, Label } from "@ogw_front/types/ui";
import { useCopyToClipboard } from "@ogw_front/composables/copy_to_clipboard";

const DEFAULT_ICON_SIZE = 14;

// The size, density, class and data-testid given to the component go to its button
interface Props {
  text: DisplayText;
  label?: Label;
  iconSize?: number;
  hideTooltip?: boolean;
}
const {
  text,
  label = "Copy",
  iconSize = DEFAULT_ICON_SIZE,
  hideTooltip = false,
} = defineProps<Props>();

interface Emits {
  copied: [];
}
const emit = defineEmits<Emits>();

const { copy, copied: isCopied } = useCopyToClipboard();

async function copyText(): Promise<void> {
  await copy(text);
  emit("copied");
}
</script>

<template>
  <v-btn
    icon
    size="x-small"
    variant="text"
    density="comfortable"
    :aria-label="label"
    @click.stop="copyText"
  >
    <v-icon
      :icon="isCopied ? 'ph-check' : 'ph-copy'"
      :size="iconSize"
      :color="isCopied ? 'success' : undefined"
    />
    <v-tooltip v-if="!hideTooltip" activator="parent" location="top">
      {{ isCopied ? "Copied" : label }}
    </v-tooltip>
  </v-btn>
</template>
