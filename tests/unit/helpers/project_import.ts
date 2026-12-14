// Third party imports
import { type MockInstance, expect } from "vitest";

// Local constants
const Z_SCALE = 1.5;
const VIEWER_CALL_COUNT = 1;

interface ProjectImportMocks {
  snapshot: {
    treeview: unknown;
    data: { items: unknown[] };
    dataStyle: unknown;
    basemap: unknown;
    hybridViewer: unknown;
  };
  viewerCall: MockInstance;
  viewerStore: { ws_connect: MockInstance; request: MockInstance };
  backStore: { request: MockInstance };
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
    remoteRender: MockInstance;
  };
  basemapStore: { reset: MockInstance; importStores: MockInstance };
  crsStore: { reset: MockInstance; importStores: MockInstance };
  feedbackStore: { add_success: MockInstance; add_error: MockInstance };
}

function verifyViewerCalls(mocks: ProjectImportMocks): void {
  expect(mocks.viewerStore.ws_connect).toHaveBeenCalledWith();
  expect(mocks.viewerCall).toHaveBeenCalledTimes(VIEWER_CALL_COUNT);
}

function verifyStoreImports(mocks: ProjectImportMocks): void {
  const { snapshot, treeviewStore, dataStore, hybridViewerStore } = mocks;

  expect(treeviewStore.importStores).toHaveBeenCalledWith(snapshot.treeview);
  expect(dataStore.importStores).toHaveBeenCalledWith(snapshot.data);
  expect(hybridViewerStore.initHybridViewer).toHaveBeenCalledWith();
  expect(hybridViewerStore.importStores).toHaveBeenCalledWith(snapshot.hybridViewer);
  expect(hybridViewerStore.setZScaling).toHaveBeenCalledWith(Z_SCALE);
}

function verifyBasemap(mocks: ProjectImportMocks): void {
  const { snapshot, basemapStore } = mocks;

  // The previous project's basemap is forgotten with the viewer, then the style is restored
  expect(basemapStore.reset).toHaveBeenCalledWith();
  expect(basemapStore.reset).toHaveBeenCalledBefore(basemapStore.importStores);
  expect(basemapStore.importStores).toHaveBeenCalledWith(snapshot.basemap);
}

function verifyDataManagement(mocks: ProjectImportMocks): void {
  const { snapshot, dataStyleStore, dataStore, treeviewStore } = mocks;

  expect(dataStyleStore.importStores).toHaveBeenCalledWith(snapshot.dataStyle);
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
  expect(mocks.viewerStore.ws_connect).not.toHaveBeenCalled();
  expect(mocks.viewerStore.request).not.toHaveBeenCalled();
  expect(mocks.treeviewStore.clear).not.toHaveBeenCalled();
  expect(mocks.basemapStore.reset).not.toHaveBeenCalled();
  expect(mocks.crsStore.reset).not.toHaveBeenCalled();
}

// Nothing was uploaded nor restored
function verifyNotRestored(mocks: ProjectImportMocks): void {
  expect(mocks.backStore.request).not.toHaveBeenCalled();

  const importers = [
    mocks.treeviewStore.importStores,
    mocks.dataStore.importStores,
    mocks.dataStyleStore.importStores,
    mocks.hybridViewerStore.importStores,
    mocks.basemapStore.importStores,
    mocks.crsStore.importStores,
  ];
  for (const importer of importers) {
    expect(importer).not.toHaveBeenCalled();
  }

  expect(mocks.feedbackStore.add_success).not.toHaveBeenCalled();
}

// A refused project leaves the open one as is: no reset, no upload, no store restored
function verifyProjectUntouched(mocks: ProjectImportMocks): void {
  verifyNotReset(mocks);
  verifyNotRestored(mocks);
}

export {
  VIEWER_CALL_COUNT,
  Z_SCALE,
  verifyBasemap,
  verifyDataManagement,
  verifyProjectUntouched,
  verifyRemaining,
  verifyStoreImports,
  verifyViewerCalls,
};
export type { ProjectImportMocks };
