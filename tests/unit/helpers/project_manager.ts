// Third party imports
import { type Mock, expect } from "vitest";

const Z_SCALE = 1.5;
const VIEWER_CALL_COUNT = 1;

// The store mocks of the project import, checked after it
interface ProjectImportMocks {
  snapshot: {
    treeview: unknown;
    data: { items: unknown[] };
    dataStyle: unknown;
    basemap: unknown;
    hybridViewer: unknown;
  };
  viewerStore: { ws_connect: Mock };
  viewerCall: Mock;
  treeviewStore: { importStores: Mock; addItem: Mock };
  dataStore: { importStores: Mock; registerObject: Mock; addItem: Mock };
  dataStyleStore: {
    importStores: Mock;
    applyAllStylesFromState: Mock;
    addDataStyle: Mock;
    applyDefaultStyle: Mock;
  };
  hybridViewerStore: {
    initHybridViewer: Mock;
    importStores: Mock;
    setZScaling: Mock;
    addItem: Mock;
    remoteRender: Mock;
  };
  basemapStore: { reset: Mock; importStores: Mock };
  feedbackStore: { add_success: Mock };
}

function verifyViewerCalls(mocks: ProjectImportMocks): void {
  expect(mocks.viewerStore.ws_connect).toHaveBeenCalledWith();
  expect(mocks.viewerCall).toHaveBeenCalledTimes(VIEWER_CALL_COUNT);
}

function verifyStoreImports(mocks: ProjectImportMocks): void {
  expect(mocks.treeviewStore.importStores).toHaveBeenCalledWith(mocks.snapshot.treeview);
  expect(mocks.dataStore.importStores).toHaveBeenCalledWith(mocks.snapshot.data);
  expect(mocks.hybridViewerStore.initHybridViewer).toHaveBeenCalledWith();
  expect(mocks.hybridViewerStore.importStores).toHaveBeenCalledWith(mocks.snapshot.hybridViewer);
  expect(mocks.hybridViewerStore.setZScaling).toHaveBeenCalledWith(Z_SCALE);
}

function verifyBasemap(mocks: ProjectImportMocks): void {
  // The previous project's basemap is forgotten with the viewer, then the style is restored
  expect(mocks.basemapStore.reset).toHaveBeenCalledWith();
  expect(mocks.basemapStore.reset).toHaveBeenCalledBefore(mocks.basemapStore.importStores);
  expect(mocks.basemapStore.importStores).toHaveBeenCalledWith(mocks.snapshot.basemap);
}

function verifyDataManagement(mocks: ProjectImportMocks): void {
  expect(mocks.dataStyleStore.importStores).toHaveBeenCalledWith(mocks.snapshot.dataStyle);
  expect(mocks.dataStyleStore.applyAllStylesFromState).toHaveBeenCalledWith();
  expect(mocks.dataStore.registerObject).toHaveBeenCalledWith("abc123", "My Data");
  expect(mocks.dataStore.addItem).toHaveBeenCalledWith(mocks.snapshot.data.items[0]);
  expect(mocks.treeviewStore.addItem).toHaveBeenCalledWith(
    "PointSet2D",
    "My Data",
    "abc123",
    "11111111-1111-1111-1111-111111111111",
    "mesh",
  );
}

function verifyRemaining(mocks: ProjectImportMocks): void {
  expect(mocks.hybridViewerStore.addItem).toHaveBeenCalledWith("abc123");
  expect(mocks.dataStyleStore.addDataStyle).toHaveBeenCalledWith("abc123", "PointSet2D");
  expect(mocks.dataStyleStore.applyDefaultStyle).toHaveBeenCalledWith("abc123");
  expect(mocks.hybridViewerStore.remoteRender).toHaveBeenCalledWith();
  expect(mocks.feedbackStore.add_success).toHaveBeenCalledWith("Project imported successfully");
}

export {
  type ProjectImportMocks,
  Z_SCALE,
  verifyBasemap,
  verifyDataManagement,
  verifyRemaining,
  verifyStoreImports,
  verifyViewerCalls,
};
