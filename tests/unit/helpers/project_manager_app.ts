// Third party imports
import backSchemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import {
  backStoreMock,
  basemapStoreMock,
  cameraManagerStoreMock,
  crsStoreMock,
  dataStoreMock,
  dataStyleStoreMock,
  hybridViewerStoreMock,
  treeviewStoreMock,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import { useAppStore } from "@ogw_front/stores/app";

// The snapshot sent by the last export_project request
function exportedSnapshot(): unknown {
  const exportCall = backStoreMock.request.mock.calls.findLast(
    ([{ schema }]) => schema.$id === backSchemas.opengeodeweb_back.export_project.$id,
  );
  const params: unknown = exportCall?.[0].params;
  if (typeof params !== "object" || params === null || !("snapshot" in params)) {
    return undefined;
  }
  return params.snapshot;
}

// Registers the core store mocks in the app store, as the app does with the real ones
function registerCoreStoreMocks(): void {
  const appStore = useAppStore();
  const coreStores = [
    treeviewStoreMock,
    dataStoreMock,
    dataStyleStoreMock,
    hybridViewerStoreMock,
    basemapStoreMock,
    cameraManagerStoreMock,
    crsStoreMock,
  ];
  for (const store of coreStores) {
    appStore.registerStore(store);
  }
}

export { exportedSnapshot, registerCoreStoreMocks };
