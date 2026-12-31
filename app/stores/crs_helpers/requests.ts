import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { DataItem } from "@ogw_front/stores/data";
import type { Ref } from "vue";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";

interface LocationRequest {
  // The globe, to choose the place of a project without CRS
  locationRequest: Ref<boolean>;
  requestLocation: () => void;
  clearLocationRequest: () => void;
}

interface CrsRequests extends LocationRequest {
  crsEditEnabled: Ref<boolean>;
  enableCrsEdit: () => void;
  crsEditRequest: Ref<DataId | undefined>;
  requestCrsEdit: (dataId: DataId, viewerId?: ViewerId) => void;
  clearCrsEditRequest: () => void;
  projectCrsEditRequest: Ref<boolean>;
  requestProjectCrsEdit: () => void;
  clearProjectCrsEditRequest: () => void;
  showCrsAlign: Ref<boolean>;
  crsAlignItem: Ref<DataItem | undefined>;
  // The viewer the alignment was opened from: the only one whose picks and preview it follows
  crsAlignViewerId: Ref<ViewerId | undefined>;
  // The viewer the CRS edit was requested from, when a viewer asked for it
  crsEditViewerId: Ref<ViewerId | undefined>;
  openCrsAlign: (item: DataItem, viewerId: ViewerId) => void;
  closeCrsAlign: () => void;
}

function useLocationRequest(): LocationRequest {
  const locationRequest = ref(false);
  return {
    locationRequest,
    requestLocation: (): void => {
      locationRequest.value = true;
    },
    clearLocationRequest: (): void => {
      locationRequest.value = false;
    },
  };
}

// The channel the shared components use to ask the host app for a CRS edit or an alignment
function useCrsRequests(): CrsRequests {
  const crsEditEnabled = ref(false);
  const crsEditRequest = ref<DataId | undefined>(undefined);
  const projectCrsEditRequest = ref(false);
  const showCrsAlign = ref(false);
  const crsAlignItem = ref<DataItem | undefined>(undefined);
  const crsAlignViewerId = ref<ViewerId | undefined>(undefined);
  const crsEditViewerId = ref<ViewerId | undefined>(undefined);

  return {
    crsEditEnabled,
    enableCrsEdit: (): void => {
      crsEditEnabled.value = true;
    },
    crsEditRequest,
    requestCrsEdit: (dataId: DataId, viewerId?: ViewerId): void => {
      crsEditRequest.value = dataId;
      crsEditViewerId.value = viewerId;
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
    ...useLocationRequest(),
    showCrsAlign,
    crsAlignItem,
    crsAlignViewerId,
    crsEditViewerId,
    openCrsAlign: (item: DataItem, viewerId: ViewerId): void => {
      crsAlignItem.value = item;
      crsAlignViewerId.value = viewerId;
      showCrsAlign.value = true;
    },
    closeCrsAlign: (): void => {
      showCrsAlign.value = false;
      crsAlignItem.value = undefined;
      crsAlignViewerId.value = undefined;
    },
  };
}

export { useCrsRequests };
