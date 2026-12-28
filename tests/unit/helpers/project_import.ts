// Third party imports
import { type MockInstance, expect } from "vitest";

// Local constants
const Z_SCALE = 1.5;
const VIEWER_CALL_COUNT = 1;
const RESTORE_COUNT = 1;

interface ProjectImportMocks {
  snapshot: {
    "treeview-viewer_1": unknown;
    data: { items: unknown[] };
    "dataStyle-viewer_1": unknown;
    basemap: unknown;
    cameraManager: unknown;
    "hybridViewer-viewer_1": unknown;
  };
  viewerCall: MockInstance;
  viewerStore: { ws_connect: MockInstance; request: MockInstance };
  backStore: { request: MockInstance; upload: MockInstance };
  treeviewStore: { clear: MockInstance; importStores: MockInstance; addItem: MockInstance };
  dataStore: { importStores: MockInstance; registerObject: MockInstance; addItem: MockInstance };
  dataStyleStore: {
    importStores: MockInstance;
    applyAllStylesFromState: MockInstance;
    addDataStyle: MockInstance;
    applyDefaultStyle: MockInstance;
  };
  hybridViewerStore: {
    initHybridViewer: MockInstance;
    importStores: MockInstance;
    setZScaling: MockInstance;
    addItem: MockInstance;
    applyAllFiltersFromState: MockInstance;
    remoteRender: MockInstance;
  };
  basemapStore: { reset: MockInstance; importStores: MockInstance };
  crsStore: { reset: MockInstance; importStores: MockInstance };
  feedbackStore: { add_success: MockInstance; add_error: MockInstance };
  cameraManagerStore: { reset: MockInstance; importStores: MockInstance };
}

function verifyViewerCalls(mocks: ProjectImportMocks): void {
  expect(mocks.viewerStore.ws_connect).toHaveBeenCalledWith();
  expect(mocks.viewerCall).toHaveBeenCalledTimes(VIEWER_CALL_COUNT);
}

function verifyStoreImports(mocks: ProjectImportMocks): void {
  const { snapshot, treeviewStore, dataStore, hybridViewerStore } = mocks;

  expect(treeviewStore.importStores).toHaveBeenCalledWith(snapshot["treeview-viewer_1"]);
  expect(dataStore.importStores).toHaveBeenCalledWith(snapshot.data);
  expect(hybridViewerStore.initHybridViewer).toHaveBeenCalledWith();
  expect(hybridViewerStore.importStores).toHaveBeenCalledWith(snapshot["hybridViewer-viewer_1"]);
  expect(hybridViewerStore.setZScaling).toHaveBeenCalledWith(Z_SCALE);
}

function verifyBasemap(mocks: ProjectImportMocks): void {
  const { snapshot, basemapStore } = mocks;

  // The previous project's basemap is forgotten with the viewer, then the style is restored
  expect(basemapStore.reset).toHaveBeenCalledWith();
  expect(basemapStore.reset).toHaveBeenCalledBefore(basemapStore.importStores);
  expect(basemapStore.importStores).toHaveBeenCalledWith(snapshot.basemap);
}

// The camera positions of the previous project are forgotten, then those of the project are loaded
function verifyCameraManager(mocks: ProjectImportMocks): void {
  const { snapshot, cameraManagerStore } = mocks;

  expect(cameraManagerStore.reset).toHaveBeenCalledBefore(cameraManagerStore.importStores);
  expect(cameraManagerStore.importStores).toHaveBeenCalledWith(snapshot.cameraManager);
}

// The tools are applied once the styles are
function verifyFiltersReplay(mocks: ProjectImportMocks): void {
  const { hybridViewerStore, dataStyleStore } = mocks;

  expect(hybridViewerStore.applyAllFiltersFromState).toHaveBeenCalledAfter(
    dataStyleStore.applyAllStylesFromState,
  );
}

function verifyDataManagement(mocks: ProjectImportMocks): void {
  const { snapshot, dataStyleStore, dataStore, treeviewStore } = mocks;

  expect(dataStyleStore.importStores).toHaveBeenCalledWith(snapshot["dataStyle-viewer_1"]);
  expect(dataStyleStore.applyAllStylesFromState).toHaveBeenCalledWith();
  expect(dataStore.registerObject).toHaveBeenCalledWith("abc123", "My Data");
  expect(dataStore.addItem).toHaveBeenCalledWith(snapshot.data.items[0]);
  expect(treeviewStore.addItem).toHaveBeenCalledWith(
    "PointSet2D",
    "My Data",
    "abc123",
    "11111111-1111-1111-1111-111111111111",
    "mesh",
  );
}

function verifyRemaining(mocks: ProjectImportMocks): void {
  const { hybridViewerStore, dataStyleStore, feedbackStore } = mocks;

  expect(hybridViewerStore.addItem).toHaveBeenCalledWith("abc123");
  expect(dataStyleStore.addDataStyle).toHaveBeenCalledWith("abc123", "PointSet2D");
  expect(dataStyleStore.applyDefaultStyle).toHaveBeenCalledWith("abc123");
  expect(hybridViewerStore.remoteRender).toHaveBeenCalledWith();
  expect(feedbackStore.add_success).toHaveBeenCalledWith("Project imported successfully");
}

// The open project was not reset
function verifyNotReset(mocks: ProjectImportMocks): void {
  const resets = [
    mocks.viewerStore.ws_connect,
    mocks.viewerStore.request,
    mocks.treeviewStore.clear,
    mocks.basemapStore.reset,
    mocks.cameraManagerStore.reset,
    mocks.crsStore.reset,
  ];
  for (const reset of resets) {
    expect(reset).not.toHaveBeenCalled();
  }
}

function storeImporters(mocks: ProjectImportMocks): MockInstance[] {
  return [
    mocks.treeviewStore.importStores,
    mocks.dataStore.importStores,
    mocks.dataStyleStore.importStores,
    mocks.hybridViewerStore.importStores,
    mocks.basemapStore.importStores,
    mocks.cameraManagerStore.importStores,
    mocks.crsStore.importStores,
  ];
}

// The stores restored in order are not imported again with the other stores
function verifyRestoredOnce(mocks: ProjectImportMocks): void {
  for (const importer of storeImporters(mocks)) {
    expect(importer).toHaveBeenCalledTimes(RESTORE_COUNT);
  }
}

// Nothing was imported by the back nor restored
function verifyNotRestored(mocks: ProjectImportMocks): void {
  expect(mocks.backStore.request).not.toHaveBeenCalled();

  for (const importer of storeImporters(mocks)) {
    expect(importer).not.toHaveBeenCalled();
  }

  expect(mocks.feedbackStore.add_success).not.toHaveBeenCalled();
}

// The open project is left as is: no reset, no import, no store restored, even if already uploaded
function verifyProjectUntouched(mocks: ProjectImportMocks): void {
  verifyNotReset(mocks);
  verifyNotRestored(mocks);
}

// A project refused when read is not even sent to the back
function verifyProjectRefused(mocks: ProjectImportMocks): void {
  verifyProjectUntouched(mocks);

  expect(mocks.backStore.upload).not.toHaveBeenCalled();
}

export {
  VIEWER_CALL_COUNT,
  Z_SCALE,
  verifyBasemap,
  verifyCameraManager,
  verifyDataManagement,
  verifyFiltersReplay,
  verifyProjectRefused,
  verifyProjectUntouched,
  verifyRemaining,
  verifyRestoredOnce,
  verifyStoreImports,
  verifyViewerCalls,
};
export type { ProjectImportMocks };
