<script setup lang="ts">
import type { ModelComponentName, ModelComponentType } from "@ogw_front/types/model";
import { formatCrs, formatCrsCode } from "@ogw_front/utils/crs";
import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataName } from "@ogw_front/types/data";
import GlassCard from "@ogw_front/components/GlassCard.vue";
import type { ModelComponentId } from "@ogw_front/types/identifiers";
import type { Title } from "@ogw_front/types/ui";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { consola } from "consola";
import { middleTruncate } from "@ogw_front/utils/string";
import { useCopyToClipboard } from "@ogw_front/composables/copy_to_clipboard";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useDataStore } from "@ogw_front/stores/data";
import { useLiveDataItem } from "@ogw_front/composables/live_data_item";
import { useMenuStore } from "@ogw_front/stores/menu";

// The component of a model the context menu is opened on, as the info card shows it
interface MeshComponentInfo {
  id?: ModelComponentId;
  title?: ModelComponentName;
  category?: ModelComponentType;
}

interface Props {
  viewerId: ViewerId;
  show: boolean;
  // oxlint-disable-next-line @typescript-eslint/no-explicit-any
  metaData: Record<string, any>;
}
const { viewerId, show, metaData } = defineProps<Props>();

interface Emits {
  "update:show": [show: boolean];
}
const emit = defineEmits<Emits>();

const MAX_SHORT_ID_LENGTH = 15;
const ID_SLICE_START = 8;
const ID_SLICE_END_OFFSET = 7;
const TRUNCATE_MAX_LENGTH = 22;
const TRUNCATE_START_CHARS = 12;
const TRUNCATE_END_CHARS = 7;

const { copy, copied } = useCopyToClipboard();
const copiedId = ref("");

function isCopied(id: DataId | ModelComponentId | undefined): boolean {
  return copied.value && copiedId.value === id;
}

const menuStore = useMenuStore();
const dataStore = useDataStore();

const componentName = ref<ModelComponentName>("");
const componentItem = ref<MeshComponentInfo | undefined>(undefined);

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

watch(
  () => menuStore.current_meta_data,
  async (newMeta) => {
    componentName.value = "";
    componentItem.value = undefined;
    if (!newMeta) {
      return;
    }

    const modelId = asString(newMeta.modelId) ?? asString(newMeta.data_id);
    if (newMeta.pickedComponentId && modelId) {
      const components = await dataStore.getAllMeshComponents(modelId);
      const comp = components.find(
        (component: MeshComponentInfo) => component.id === newMeta.pickedComponentId,
      );
      if (comp) {
        componentName.value = comp.title;
        componentItem.value = comp;
      }
    }
  },
  { immediate: true },
);

const cleanName = computed<DataName>(() => {
  const meta = menuStore.current_meta_data;
  if (!meta) {
    return "Unnamed Object";
  }
  if (componentName.value && meta.viewer_object_type === "model_component") {
    return componentName.value;
  }
  return asString(meta.name) ?? "Unnamed Object";
});

const displayTitle = computed<Title>(() => {
  const name = cleanName.value;
  if (!name) {
    return "";
  }
  return middleTruncate(name, TRUNCATE_MAX_LENGTH, TRUNCATE_START_CHARS, TRUNCATE_END_CHARS);
});

const displayComponentTitle = computed<Title>(() => {
  if (!componentItem.value) {
    return "";
  }
  return middleTruncate(
    componentItem.value.title,
    TRUNCATE_MAX_LENGTH,
    TRUNCATE_START_CHARS,
    TRUNCATE_END_CHARS,
  );
});

async function copyId(targetId: DataId | ModelComponentId | undefined): Promise<void> {
  if (!targetId) {
    return;
  }
  try {
    await copy(targetId);
    copiedId.value = targetId;
  } catch (error) {
    consola.error("Failed to copy ID:", error);
  }
}

function formatId(id: DataId | ModelComponentId | undefined): string {
  if (!id) {
    return "";
  }
  if (id.length <= MAX_SHORT_ID_LENGTH) {
    return id;
  }
  return `${id.slice(0, ID_SLICE_START)}...${id.slice(id.length - ID_SLICE_END_OFFSET)}`;
}

const formattedId = computed<string>(() => formatId(metaData.data_id));

const crsStore = useCrsStore();
// A model component shares the model CRS: the CRS row is only shown for a data
const isData = computed<boolean>(
  () => metaData.data_id !== undefined && metaData.modelId === undefined,
);
// The menu metadata is a snapshot taken when it opened: read the item live so a CRS edit shows at once
const liveItem = useLiveDataItem(() => (isData.value ? metaData.data_id : undefined));
const liveCrs = computed(() => liveItem.value?.crs ?? metaData.crs);
</script>

<template>
  <v-fade-transition>
    <v-sheet
      v-if="show"
      data-testid="infoCard"
      class="object-name-popover bg-transparent"
      @mousedown.stop
      @click.stop
    >
      <GlassCard
        variant="panel"
        padding="pa-2 px-3"
        rounded="lg"
        class="elevation-12 text-center border-thin"
        min-width="140"
        max-width="250"
      >
        <v-row no-gutters class="flex-column align-center">
          <v-col
            class="text-subtitle-2 font-weight-bold text-truncate w-100 pa-0"
            cols="auto"
            style="line-height: 1.3"
          >
            {{ displayTitle }}
          </v-col>
          <v-col
            class="text-caption font-weight-black text-uppercase text-secondary pa-0"
            style="font-size: 0.68rem; line-height: 1.2"
          >
            {{ metaData.geode_object_type }}
          </v-col>
          <v-col
            v-if="metaData.data_id"
            class="id-badge-container mt-1 d-inline-flex align-center px-2 py-0.5"
            @click.stop="copyId(metaData.data_id)"
          >
            <span class="id-text">
              {{ isCopied(metaData.data_id) ? "COPIED!" : formattedId }}
            </span>
            <v-icon
              :icon="isCopied(metaData.data_id) ? 'ph-check' : 'ph-copy'"
              size="10"
              :color="isCopied(metaData.data_id) ? 'success' : undefined"
              class="ml-1"
            />
          </v-col>
          <v-col
            v-if="isData"
            class="mt-1 d-inline-flex align-center px-2 py-0.5 text-caption"
            style="font-size: 0.6rem"
          >
            <span class="font-weight-black text-secondary mr-1">CRS</span>
            <span class="id-text" data-testid="infoCrsValue">{{ formatCrsCode(liveCrs) }}</span>
            <v-tooltip activator="parent" location="top">{{ formatCrs(liveCrs) }}</v-tooltip>
            <v-btn
              v-if="crsStore.crsEditEnabled"
              data-testid="infoEditCrsBtn"
              icon="ph-pencil-simple"
              variant="text"
              density="compact"
              size="x-small"
              class="ml-1"
              @click.stop="crsStore.requestCrsEdit(metaData.data_id, viewerId)"
            />
          </v-col>

          <template v-if="componentItem">
            <v-divider class="w-100 my-2" opacity="0.2" />
            <v-col
              class="text-subtitle-2 font-weight-bold text-truncate w-100 pa-0"
              cols="auto"
              style="line-height: 1.3"
            >
              {{ displayComponentTitle }}
            </v-col>
            <v-col
              class="text-caption font-weight-black text-uppercase text-secondary pa-0"
              style="font-size: 0.68rem; line-height: 1.2"
            >
              {{ componentItem.category }}
            </v-col>
            <v-col
              class="id-badge-container mt-1 d-inline-flex align-center px-2 py-0.5"
              @click.stop="copyId(componentItem.id)"
            >
              <span class="id-text">
                {{ isCopied(componentItem.id) ? "COPIED!" : formatId(componentItem.id) }}
              </span>
              <v-icon
                :icon="isCopied(componentItem.id) ? 'ph-check' : 'ph-copy'"
                size="10"
                :color="isCopied(componentItem.id) ? 'success' : undefined"
                class="ml-1"
              />
            </v-col>
          </template>
        </v-row>
      </GlassCard>
    </v-sheet>
  </v-fade-transition>
</template>

<style scoped>
.id-badge-container {
  font-family: monospace;
  font-size: 0.6rem;
  background: rgba(var(--v-theme-on-surface), 0.06);
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  border-radius: 4px;
  cursor: pointer;
  user-select: none;
  transition: all 0.2s ease;
  opacity: 0.8;
}

.id-badge-container:hover {
  background: rgba(var(--v-theme-primary), 0.12);
  border-color: rgba(var(--v-theme-primary), 0.35);
  opacity: 1;
  transform: scale(1.03);
}

.id-badge-container:active {
  transform: scale(0.97);
}

.id-text {
  letter-spacing: 0.5px;
  color: rgba(var(--v-theme-on-surface), 0.85);
}

.object-name-popover {
  position: absolute;
  bottom: 110px; /* Positions it beautifully above the circular menu */
  left: 50%;
  transform: translateX(-50%);
  z-index: 3;
  pointer-events: auto;
}
</style>
