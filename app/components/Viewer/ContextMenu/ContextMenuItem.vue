<script setup lang="ts">
import type { IconName, ImageSource, MenuItemIndex, Pixels, Tooltip } from "@ogw_front/types/ui";
import {
  type MenuSide,
  injectMenuItemCount,
  menuItemSide,
} from "@ogw_front/composables/circular_menu";
import { PANEL_FEATURES, type PanelName } from "#build/features";
import type { FeatureGroup } from "@ogw_front/types/features";
import GlassCard from "@ogw_front/components/GlassCard.vue";
import InfoTooltip from "@ogw_front/components/InfoTooltip.vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { featureGroup } from "@ogw_front/utils/feature_ids";
import { useAdaptiveStyles } from "@ogw_front/composables/use_adaptive_styles";
import { useMenuStore } from "@ogw_front/stores/menu";
import { useTheme } from "vuetify";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

const CARD_WIDTH = 300;
const CARD_HEIGHT = 500;
const MARGIN = 60;
const OFFSET = 40;

const menuStore = useMenuStore();
const theme = useTheme();
const primaryColor = computed(() => theme.current.value.colors.primary);

interface Props {
  viewerId: ViewerId;
  index: MenuItemIndex;
  tooltip: Tooltip;
  // An image, or an icon name of the app icon set (ph-...)
  btnImage?: ImageSource;
  btnIcon?: IconName;
  // A name of its own, for the build to list the settings it opens. They are all of the same group
  panel?: PanelName;
}
const {
  viewerId,
  index,
  tooltip,
  btnImage = "",
  btnIcon = "",
  panel = undefined,
} = defineProps<Props>();

const settings = computed(() => panel && PANEL_FEATURES[panel]);
const settingsGroup = computed<FeatureGroup | undefined>(() => {
  const [firstSetting] = settings.value ?? [];
  return firstSetting && featureGroup(firstSetting);
});

const itemCount = injectMenuItemCount();
const tooltipLocation = computed<MenuSide>(() => menuItemSide(index, itemCount.value));

const buttonCoords = computed(() => {
  const angle = (index / itemCount.value) * 2 * Math.PI;
  const deltaX = Math.cos(angle) * menuStore.menuRadius;
  const deltaY = Math.sin(angle) * menuStore.menuRadius;
  const size = 40;
  return {
    x: menuStore.containerLeft + menuStore.menuX + deltaX - size / 2,
    y: menuStore.containerTop + menuStore.menuY + deltaY - size / 2,
    width: size,
    height: size,
  };
});

const { adaptiveStyles } = useAdaptiveStyles(viewerId, buttonCoords, {
  minOpacity: 0.35,
  maxOpacity: 1,
});

const TREEVIEW_MARGIN_LEFT = 10;
const TREEVIEW_MARGIN_RIGHT = 20;
const TREEVIEW_ICON_WIDTH = 48;

const treeviewStore = useTreeviewStore(viewerId);
const isOverTreeview = computed<boolean>(() => {
  const hasAdditional = treeviewStore.opened_views.some((view) => view.id !== "main");
  const hasMain = treeviewStore.opened_views.some((view) => view.id === "main");
  const firstColWidth = hasMain ? treeviewStore.panelWidth : 0;
  const secondColWidth = hasAdditional ? treeviewStore.additionalPanelWidth : 0;
  const treeviewWidth =
    TREEVIEW_MARGIN_LEFT +
    TREEVIEW_ICON_WIDTH +
    firstColWidth +
    secondColWidth +
    TREEVIEW_MARGIN_RIGHT;
  return buttonCoords.value.x < treeviewWidth;
});

const isOverToolbar = computed<boolean>(() => {
  const toolbarEl = document.querySelector(`[data-viewer-id="${viewerId}"] .view-toolbar`);
  if (!toolbarEl) {
    return false;
  }
  const rect = toolbarEl.getBoundingClientRect();
  const btn = buttonCoords.value;
  return (
    btn.x < rect.right &&
    btn.x + btn.width > rect.left &&
    btn.y < rect.bottom &&
    btn.y + btn.height > rect.top
  );
});

const computedItemStyles = computed<Record<string, string>>(() => {
  if (isOverTreeview.value || isOverToolbar.value) {
    return {
      "--adaptive-blur": "15px",
      "--adaptive-opacity": 0.85,
      "--adaptive-brightness": 1.15,
    };
  }
  return adaptiveStyles.value;
});

const is_active = computed<boolean>(() => menuStore.active_item_index === index);
const optionsRef = ref<HTMLElement | undefined>(undefined);
const { height: optionsHeight } = useElementSize(optionsRef);

const maxCardHeight = computed<Pixels>(() =>
  Math.min(CARD_HEIGHT, menuStore.containerHeight - OFFSET),
);

const optionsStyle = computed<Record<string, string>>(() => {
  if (!is_active.value || !optionsHeight.value) {
    return {};
  }
  const angle = (index / itemCount.value) * 2 * Math.PI;
  const radius = menuStore.menuRadius;
  const absoluteButtonY = menuStore.menuY + Math.sin(angle) * radius;
  const height = optionsHeight.value;
  const margin = MARGIN;
  let offsetY = 0;

  if (absoluteButtonY - height / 2 < margin) {
    offsetY = margin - (absoluteButtonY - height / 2);
  } else if (absoluteButtonY + height / 2 > menuStore.containerHeight - margin) {
    offsetY = menuStore.containerHeight - margin - (absoluteButtonY + height / 2);
  }
  return { top: `calc(50% + ${offsetY}px)` };
});

const optionsClass = computed<string>(() => {
  const loc = tooltipLocation.value;
  const margin = MARGIN;
  const radius = menuStore.menuRadius;
  if (loc === "right") {
    return menuStore.menuX + radius + margin + CARD_WIDTH > menuStore.containerWidth
      ? "options-left"
      : "options-right";
  }
  return menuStore.menuX - radius - margin - CARD_WIDTH < 0 ? "options-right" : "options-left";
});

function toggleOptions(): void {
  menuStore.toggleItemOptions(index);
}

watch(
  () => menuStore.current_feature,
  (feature) => {
    if (feature !== undefined && settings.value?.includes(feature) && !is_active.value) {
      toggleOptions();
    }
  },
  { immediate: true },
);
</script>
<template>
  <v-sheet class="menu-item-container transition-swing" color="transparent">
    <v-btn
      icon
      variant="outlined"
      :active="is_active"
      @click.stop="toggleOptions"
      class="menu-btn"
      :data-testid="is_active ? 'activeCircularMenuItemButton' : 'circularMenuItemButton'"
      elevation="2"
      :style="computedItemStyles"
    >
      <v-icon v-if="btnIcon" :icon="btnIcon" size="28" />
      <v-img
        v-else
        :src="btnImage"
        height="28"
        width="28"
        class="ogw-svg-icon"
        style="pointer-events: none; object-fit: contain"
      />
      <InfoTooltip
        :text="tooltip"
        :location="tooltipLocation"
        :opens="settingsGroup"
        :features="settings"
        :disabled="is_active"
      />
    </v-btn>

    <v-sheet
      v-if="is_active"
      ref="optionsRef"
      class="menu-options d-flex align-center pa-0"
      :class="optionsClass"
      :style="optionsStyle"
      color="transparent"
      @click.stop
    >
      <GlassCard
        @click.stop
        width="320"
        :max-height="maxCardHeight"
        :ripple="false"
        variant="panel"
        padding="pa-0"
        class="elevation-24"
        style="overflow: hidden; display: flex; flex-direction: column"
      >
        <v-card-title class="text-subtitle-1 pt-3 pb-0 px-3 font-weight-bold">{{
          tooltip
        }}</v-card-title>
        <v-card-text class="px-3 pb-3 pt-1" style="overflow-y: auto; flex: 1; min-height: 0">
          <slot name="options" />
        </v-card-text>
      </GlassCard>
    </v-sheet>
  </v-sheet>
</template>

<style scoped>
.menu-item-container {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s ease;
}

.menu-btn {
  background: transparent !important;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)) !important;
  position: relative;
  overflow: hidden;
  transition: all 0.2s ease;
}

.menu-btn::before {
  content: "";
  position: absolute;
  inset: 0;
  background: rgba(
    var(--v-theme-surface),
    max(var(--adaptive-opacity), var(--ogw-viewer-glass-min-opacity, 0))
  );
  backdrop-filter: blur(var(--adaptive-blur)) brightness(var(--adaptive-brightness));
  -webkit-backdrop-filter: blur(var(--adaptive-blur)) brightness(var(--adaptive-brightness));
  z-index: 0;
  pointer-events: none;
  border-radius: inherit;
  transition:
    background-color 0.2s ease,
    backdrop-filter 0.2s ease;
}

.menu-btn:hover {
  transform: scale(1.1);
}

.menu-btn:hover::before {
  background: rgba(
    var(--v-theme-surface),
    calc(max(var(--adaptive-opacity, 0.15), var(--ogw-viewer-glass-min-opacity, 0)) + 0.15)
  );
}

.menu-btn.v-btn--active {
  background-color: v-bind(primaryColor) !important;
  color: rgb(var(--v-theme-on-primary)) !important;
}

.menu-btn.v-btn--active::before {
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

.ogw-svg-icon ::v-deep(.v-img__img) {
  filter: var(--ogw-svg-icon-filter, none);
}

.menu-btn.v-btn--active ::v-deep(.v-img__img) {
  filter: var(--ogw-svg-icon-active-filter, invert(100%));
}

.menu-options {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 4;
}

.options-right {
  left: 60px;
}

.options-left {
  right: 60px;
}

:deep(.v-field) {
  min-height: 30px !important;
  height: 30px !important;
  border-radius: 6px !important;
}

:deep(.v-field__input) {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  min-height: 30px !important;
  height: 30px !important;
  font-size: 0.95rem !important;
  align-items: center;
}

:deep(.v-field__append-inner) {
  align-items: center;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 30px !important;
}

:deep(.v-field__append-inner .v-icon) {
  font-size: 16px !important;
}

:deep(.v-field-label) {
  font-size: 0.75rem !important;
  top: 6px !important;
}

:deep(.v-field-label--floating) {
  top: -8px !important;
  font-size: 0.7rem !important;
}
</style>
