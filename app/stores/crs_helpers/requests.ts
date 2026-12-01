import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataItem } from "@ogw_front/stores/data";
import type { Ref } from "vue";
import type { SceneId } from "@ogw_internal/stores/scenes/types";

interface CrsRequests {
  crsEditEnabled: Ref<boolean>;
  enableCrsEdit: () => void;
  crsEditRequest: Ref<DataId | undefined>;
  requestCrsEdit: (dataId: DataId, sceneId?: SceneId) => void;
  clearCrsEditRequest: () => void;
  projectCrsEditRequest: Ref<boolean>;
  requestProjectCrsEdit: () => void;
  clearProjectCrsEditRequest: () => void;
  showCrsAlign: Ref<boolean>;
  crsAlignItem: Ref<DataItem | undefined>;
  // The scene the alignment was opened from: the only one whose picks and preview it follows
  crsAlignSceneId: Ref<SceneId | undefined>;
  // The scene the CRS edit was requested from, when a scene asked for it
  crsEditSceneId: Ref<SceneId | undefined>;
  openCrsAlign: (item: DataItem, sceneId: SceneId) => void;
  closeCrsAlign: () => void;
}

// The channel the shared components use to ask the host app for a CRS edit or an alignment
function useCrsRequests(): CrsRequests {
  const crsEditEnabled = ref(false);
  const crsEditRequest = ref<DataId | undefined>(undefined);
  const projectCrsEditRequest = ref(false);
  const showCrsAlign = ref(false);
  const crsAlignItem = ref<DataItem | undefined>(undefined);
  const crsAlignSceneId = ref<SceneId | undefined>(undefined);
  const crsEditSceneId = ref<SceneId | undefined>(undefined);

  return {
    crsEditEnabled,
    enableCrsEdit: (): void => {
      crsEditEnabled.value = true;
    },
    crsEditRequest,
    requestCrsEdit: (dataId: DataId, sceneId?: SceneId): void => {
      crsEditRequest.value = dataId;
      crsEditSceneId.value = sceneId;
    },
    clearCrsEditRequest: (): void => {
      crsEditRequest.value = undefined;
    },
    projectCrsEditRequest,
    requestProjectCrsEdit: (): void => {
      projectCrsEditRequest.value = true;
    },
    clearProjectCrsEditRequest: (): void => {
      projectCrsEditRequest.value = false;
    },
    showCrsAlign,
    crsAlignItem,
    crsAlignSceneId,
    crsEditSceneId,
    openCrsAlign: (item: DataItem, sceneId: SceneId): void => {
      crsAlignItem.value = item;
      crsAlignSceneId.value = sceneId;
      showCrsAlign.value = true;
    },
    closeCrsAlign: (): void => {
      showCrsAlign.value = false;
      crsAlignItem.value = undefined;
      crsAlignSceneId.value = undefined;
    },
  };
}

export { useCrsRequests };
