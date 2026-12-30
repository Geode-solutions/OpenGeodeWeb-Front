<script setup lang="ts">
import type { SearchQuery, SortType } from "@ogw_front/types/ui";
import ActionButton from "@ogw_front/components/ActionButton.vue";
import FeatureTooltip from "@ogw_front/components/FeatureTooltip.vue";
import SearchBar from "@ogw_front/components/SearchBar.vue";
import type { TreeFilterCategory } from "@ogw_front/types/tree";

// The events of the search, sort and fold toolbar of an object tree

interface Props {
  search: SearchQuery;
  sortType: SortType;
  filterOptions: Record<TreeFilterCategory, boolean>;
  availableFilterOptions: TreeFilterCategory[];
  isCollapsed: boolean;
}
const { search, sortType, filterOptions, availableFilterOptions, isCollapsed } =
  defineProps<Props>();

interface ObjectTreeControlsEmits {
  "update:search": [search: SearchQuery];
  "toggle-sort": [];
  "collapse-all": [];
  "expand-all": [];
}
const emit = defineEmits<ObjectTreeControlsEmits>();

const showSearch = ref<boolean>(false);
const capsule = useTemplateRef("capsule");

// The search field takes the focus as soon as it shows, so typing goes straight into it
watch(
  () => showSearch.value,
  async (val) => {
    if (!val) {
      emit("update:search", "");
      return;
    }
    await nextTick();
    capsule.value
      ?.querySelector<HTMLInputElement>('[data-testid="searchObjectsInput"] input')
      ?.focus();
  },
);

// Leaving the toolbar folds an empty search back; a search in progress stays shown with its query
function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget;
  if (next instanceof Node && capsule.value?.contains(next)) {
    return;
  }
  if (search === "") {
    showSearch.value = false;
  }
}
</script>

<template>
  <v-row density="compact" align="center" class="controls-row pa-1 py-0">
    <v-col cols="12">
      <div
        ref="capsule"
        class="controls-capsule d-flex align-center rounded-pill overflow-hidden"
        :class="{ 'is-expanded': showSearch }"
        @focusout="onFocusOut"
      >
        <ActionButton
          data-testid="searchObjectsButton"
          feature="objectTree.search"
          icon="ph-magnifying-glass"
          tooltipLocation="bottom"
          variant="text"
          :aria-pressed="showSearch"
          @click="showSearch = !showSearch"
        />

        <v-expand-x-transition>
          <div v-if="showSearch" class="flex-grow-1 ms-1 text-no-wrap overflow-hidden">
            <SearchBar
              data-testid="searchObjectsInput"
              :model-value="search"
              placeholder="Search objects..."
              variant="plain"
              density="compact"
              prepend-inner-icon=""
              autofocus
              @update:model-value="emit('update:search', $event)"
            />
          </div>
        </v-expand-x-transition>

        <div class="d-flex align-center">
          <v-fade-transition>
            <v-divider
              v-if="!showSearch"
              vertical
              inset
              class="mx-1 align-self-center"
              style="height: 20px"
            />
          </v-fade-transition>
          <ActionButton
            data-testid="sortObjectsButton"
            :icon="sortType === 'name' ? 'ph-sort-ascending' : 'ph-list-numbers'"
            variant="text"
            tooltipLocation="bottom"
            @click="emit('toggle-sort')"
          >
            <FeatureTooltip feature="objectTree.sort" icon="ph-sort-ascending" location="bottom" />
          </ActionButton>
          <v-menu :close-on-content-click="false">
            <template #activator="{ props: menuProps }">
              <ActionButton
                data-testid="filterObjectsButton"
                feature="objectTree.filter"
                icon="ph-funnel-simple"
                variant="text"
                tooltipLocation="bottom"
                v-bind="menuProps"
              />
            </template>
            <v-list class="mt-1">
              <v-list-item v-for="category_id in availableFilterOptions" :key="category_id">
                <v-checkbox
                  v-model="filterOptions[category_id]"
                  :label="category_id"
                  hide-details
                  density="compact"
                  :data-testid="'filterCheckbox-' + category_id"
                />
              </v-list-item>
            </v-list>
          </v-menu>
          <ActionButton
            data-testid="CollapseOrExpandAll"
            :icon="isCollapsed ? 'ph-arrows-out-line-vertical' : 'ph-arrows-in-line-vertical'"
            variant="text"
            tooltipLocation="bottom"
            @click="isCollapsed ? emit('expand-all') : emit('collapse-all')"
          >
            <FeatureTooltip
              feature="objectTree.fold"
              icon="ph-arrows-in-line-vertical"
              location="bottom"
            />
          </ActionButton>
        </div>
      </div>
    </v-col>
  </v-row>
</template>

<style scoped>
/* Apps can line the first icon up with the panel header icon (fallbacks: the former look) */
.controls-row {
  /* Apps can space the toolbar from the panel header above and the first row below */
  padding-block: var(--ogw-viewer-controls-padding-block, 0px) !important;
  padding-left: calc(
    var(--ogw-viewer-controls-inset, 4px) + var(--tree-box-content-inset, 0px)
  ) !important;
}

.controls-capsule {
  height: 32px;
  padding-inline: var(--ogw-viewer-controls-padding, 4px);
  border: 1px solid transparent;
  transition: all 0.3s ease;
  width: fit-content;
}

.controls-capsule.is-expanded {
  width: 100%;
  background-color: rgba(var(--v-theme-on-surface), 0.05);
  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}

.controls-capsule:hover:not(.is-expanded) {
  background-color: rgba(var(--v-theme-on-surface), 0.05);
  border: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}

:deep(.v-field__input) {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  min-height: 32px !important;
  display: flex;
  align-items: center;
}

.controls-capsule :deep(.v-btn .v-icon) {
  font-size: var(--ogw-viewer-controls-icon-size, 28px) !important;
  width: var(--ogw-viewer-controls-icon-size, 28px) !important;
  height: var(--ogw-viewer-controls-icon-size, 28px) !important;
}

:deep(.v-field__field) {
  height: 32px !important;
}
</style>
