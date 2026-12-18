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
    cameraManager: unknown;
    hybridViewer: unknown;
  };
  viewerCall: MockInstance;
  viewerStore: { ws_connect: MockInstance };
  treeviewStore: { importStores: MockInstance; addItem: MockInstance };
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
  cameraManagerStore: { reset: MockInstance; importStores: MockInstance };
  feedbackStore: { add_success: MockInstance };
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

export {
  VIEWER_CALL_COUNT,
  Z_SCALE,
  verifyBasemap,
  verifyCameraManager,
  verifyDataManagement,
  verifyFiltersReplay,
  verifyRemaining,
  verifyStoreImports,
  verifyViewerCalls,
};
export type { ProjectImportMocks };
