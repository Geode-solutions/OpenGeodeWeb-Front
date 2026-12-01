<script setup lang="ts">
// oxlint-disable id-length since vuetify require { r,g,b} format to work
import { formatColorString, parseColorString, parseHexColor } from "@ogw_front/utils/color_picker";
import type { ColorMode } from "@ogw_front/types/ui";
import type { ColorRGBA } from "@geode/opengeodeweb-viewer/schema_types";
import { useCopyToClipboard } from "@ogw_front/composables/copy_to_clipboard";

// A color as the vuetify color picker gives it, with 0-255 channels and a 0-1 alpha
interface VuetifyColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Props {
  disabledAlpha?: boolean;
}
const { disabledAlpha = false } = defineProps<Props>();

const colorPickerWrapperRef = useTemplateRef<HTMLElement>("colorPickerWrapperRef");
const { pressed } = useMousePressed({ target: colorPickerWrapperRef });

const model = defineModel<ColorRGBA>();
const { copy, copied } = useCopyToClipboard();
// Browser eye dropper: picks the color of any pixel on the screen (Chromium, Electron)
const { isSupported: isEyeDropperSupported, open: openEyeDropper } = useEyeDropper();

const currentMode = ref<ColorMode>(disabledAlpha ? "rgb" : "rgba");
const colorInputText = ref("");

const initialColor = model.value as ColorRGBA;
const vuetifyColor = ref({
  r: initialColor.red,
  g: initialColor.green,
  b: initialColor.blue,
  a: initialColor.alpha,
});

function updateInputTextFromColor(red: number, green: number, blue: number, alpha: number): void {
  colorInputText.value =
    disabledAlpha || currentMode.value === "rgb"
      ? `${red}, ${green}, ${blue}`
      : `${red}, ${green}, ${blue}, ${alpha}`;
}

function commitColorToModel(): void {
  const { r: red, g: green, b: blue, a: alpha } = vuetifyColor.value;
  model.value = { red, green, blue, alpha };
}

function onPickerUpdate(color: VuetifyColor): void {
  const red = Math.round(color.r);
  const green = Math.round(color.g);
  const blue = Math.round(color.b);
  let alpha = 1;
  if (!disabledAlpha) {
    alpha = Number(color.a.toFixed(2));
  }

  vuetifyColor.value = { r: red, g: green, b: blue, a: alpha };
  updateInputTextFromColor(red, green, blue, alpha);
  if (!pressed.value) {
    commitColorToModel();
  }
}

function toggleMode(): void {
  if (disabledAlpha) {
    return;
  }
  currentMode.value = currentMode.value === "rgba" ? "rgb" : "rgba";
  const { r: red, g: green, b: blue, a: alpha } = vuetifyColor.value;
  updateInputTextFromColor(red, green, blue, alpha);
}

async function copyToClipboard(): Promise<void> {
  const { r: red, g: green, b: blue, a: alpha } = vuetifyColor.value;
  await copy(formatColorString({ red, green, blue, alpha }, currentMode.value));
}

async function pickScreenColor(): Promise<void> {
  let result: { sRGBHex: string } | undefined = undefined;
  try {
    result = await openEyeDropper();
  } catch {
    // The user cancelled the pick (Escape)
    return;
  }
  if (!result) {
    return;
  }
  const picked = parseHexColor(result.sRGBHex);
  if (!picked) {
    return;
  }
  const { red, green, blue } = picked;
  // A screen pixel has no transparency: keep the current alpha
  const { a: alpha } = vuetifyColor.value;
  vuetifyColor.value = { r: red, g: green, b: blue, a: alpha };
  model.value = { red, green, blue, alpha };
  updateInputTextFromColor(red, green, blue, alpha);
}

function parseAndApplyText(text: string): boolean {
  const parsed = parseColorString(text);
  if (!parsed) {
    return false;
  }

  const { red, green, blue, alpha: rawAlpha } = parsed;
  const alpha = disabledAlpha ? 1 : rawAlpha;

  if (!disabledAlpha && alpha < 1) {
    currentMode.value = "rgba";
  }

  vuetifyColor.value = { r: red, g: green, b: blue, a: alpha };
  model.value = { red, green, blue, alpha };
  updateInputTextFromColor(red, green, blue, alpha);
  return true;
}

function onInputPaste(event: ClipboardEvent): void {
  event.preventDefault();
  const text = event.clipboardData?.getData("text/plain") ?? "";
  parseAndApplyText(text);
}

function onInputCommit(): void {
  if (!parseAndApplyText(colorInputText.value)) {
    const { r: red, g: green, b: blue, a: alpha } = vuetifyColor.value;
    updateInputTextFromColor(red, green, blue, alpha);
  }
}

watch(
  model,
  (newValue) => {
    if (!newValue) {
      return;
    }
    const { red, green, blue, alpha } = newValue;
    if (
      vuetifyColor.value.r !== red ||
      vuetifyColor.value.g !== green ||
      vuetifyColor.value.b !== blue ||
      vuetifyColor.value.a !== alpha
    ) {
      vuetifyColor.value = { r: red, g: green, b: blue, a: alpha };
    }
    updateInputTextFromColor(red, green, blue, alpha);
  },
  { deep: true, immediate: true },
);

watch(pressed, (isPressed) => {
  if (!isPressed) {
    commitColorToModel();
  }
});

watch(
  () => disabledAlpha,
  (disabled) => {
    if (disabled) {
      currentMode.value = "rgb";
      if (model.value) {
        model.value = { ...model.value, alpha: 1 };
      }
    }
  },
);
</script>

<template>
  <div
    ref="colorPickerWrapperRef"
    class="color-picker-wrapper mx-auto rounded-lg overflow-hidden border"
  >
    <v-color-picker
      data-testid="colorPicker"
      :model-value="vuetifyColor"
      @update:model-value="onPickerUpdate"
      mode="rgba"
      flat
      canvas-height="75"
      hide-eye-dropper
      hide-inputs
      :disabled-alpha="disabledAlpha"
      width="220"
      class="mx-auto bg-transparent"
    />

    <div class="color-picker-controls pa-2 pt-0">
      <div class="d-flex align-center justify-space-between px-1 mb-1">
        <div class="d-flex align-center ga-1">
          <span
            class="text-caption font-weight-medium text-uppercase text-medium-emphasis"
            style="font-size: 0.68rem"
          >
            {{ currentMode }}
          </span>
          <v-btn
            v-if="!disabledAlpha"
            icon
            density="compact"
            variant="text"
            size="small"
            @click="toggleMode"
            v-tooltip="'Swap mode (RGB / RGBA)'"
          >
            <v-icon icon="ph-arrows-left-right" size="16" />
          </v-btn>
        </div>

        <div class="d-flex align-center ga-1">
          <v-btn
            v-if="isEyeDropperSupported"
            data-testid="eyeDropperBtn"
            icon
            density="compact"
            variant="text"
            size="small"
            @click="pickScreenColor"
            v-tooltip="'Pick a color from the screen'"
          >
            <v-icon icon="ph-eyedropper" size="18" />
          </v-btn>
          <v-btn
            data-testid="copyColorBtn"
            icon
            density="compact"
            variant="text"
            size="small"
            @click="copyToClipboard"
            v-tooltip="'Copy to clipboard'"
          >
            <v-icon
              :icon="copied ? 'ph-check' : 'ph-copy'"
              size="18"
              :color="copied ? 'success' : undefined"
            />
          </v-btn>
        </div>
      </div>

      <input
        data-testid="colorInput"
        v-model="colorInputText"
        class="color-input-field"
        type="text"
        spellcheck="false"
        autocomplete="off"
        @paste="onInputPaste"
        @change="onInputCommit"
        @keydown.enter.prevent="onInputCommit"
      />
    </div>
  </div>
</template>

<style scoped>
.color-picker-wrapper {
  width: 220px;
  background-color: rgba(var(--v-theme-surface), 0.95);
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)) !important;
  outline: none;
}

:deep(.v-color-picker) {
  background-color: transparent !important;
  box-shadow: none !important;
}

:deep(.v-color-picker-canvas),
:deep(.v-color-picker__preview),
:deep(.v-color-picker__controls) {
  box-shadow: none !important;
}

:deep(.v-color-picker__controls) {
  padding: 4px 8px 0 !important;
}

:deep(.v-color-picker__dot) {
  width: 18px !important;
  height: 18px !important;
  box-shadow: none !important;
}

:deep(.v-color-picker__preview) {
  margin-bottom: 0 !important;
}

.color-input-field {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  background-color: rgba(var(--v-theme-on-surface), 0.08);
  border: 1px solid transparent;
  border-radius: 6px;
  outline: none;
  color: inherit;
  font-size: 0.82rem;
  font-family: monospace;
  letter-spacing: 0.5px;
  text-align: center;
  transition: border-color 0.15s ease;
}

.color-input-field:focus {
  border-color: rgba(var(--v-theme-on-surface), 0.3);
}
</style>
