// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import backSchemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { vi } from "vitest";
import { z } from "zod";

// Local imports
import type { ProjectImportMocks } from "@ogw_tests/unit/helpers/project_import";
import { appMode } from "@ogw_shared/app_mode";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";

const exportProjectBlob = new Blob(["veasecontent"], { type: "application/octet-stream" });

const backStoreMock = {
  request: vi.fn(async ({ schema }: { schema: { $id: string }; params?: unknown }) => {
    await Promise.resolve();
    if (schema.$id === backSchemas.opengeodeweb_back.export_project.$id) {
      return exportProjectBlob;
    }
    return { snapshot: snapshotMock };
  }),
  upload: vi.fn<(file: File) => Promise<void>>().mockResolvedValue(undefined),
};
const infraStoreMock = {
  app_mode: appMode.BROWSER,
};
const viewerStoreMock = {
  ws_connect: vi.fn().mockResolvedValue(undefined),
  base_url: vi.fn(() => ""),
  // Each viewer of the project is created again in the viewer
  request: vi.fn().mockResolvedValue({ view_id: "view" }),
  forget_view_size: vi.fn(),
};
// The core stores save their part of snapshotMock, at version 1
const treeviewStoreMock = {
  $id: "treeview-viewer_1",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock["treeview-viewer_1"]),
  $dispose: vi.fn(),
  clear: vi.fn(),
  importStores: vi.fn().mockResolvedValue(undefined),
  finalizeImportSelection: vi.fn(),
  addItem: vi.fn().mockResolvedValue(undefined),
  untilLoaded: vi.fn(async (_dataId: string, importing: Promise<string>) => {
    const dataId = await importing;
    return dataId;
  }),
};
const dataStoreMock = {
  $id: "data",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock.data),
  clear: vi.fn(),
  registerObject: vi.fn().mockResolvedValue(undefined),
  addItem: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn().mockResolvedValue(undefined),
  isViewable: vi.fn().mockReturnValue(true),
  isRegistered: vi.fn().mockReturnValue(true),
  item: vi.fn().mockResolvedValue({
    data_id: "abc123",
    geode_id: "11111111-1111-1111-1111-111111111111",
    viewer_object_type: "mesh",
    geode_object_type: "PointSet2D",
    name: "My Data",
  }),
  fetchIsViewable: vi.fn().mockResolvedValue(true),
};
const dataStyleStoreMock = {
  $id: "dataStyle-viewer_1",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock["dataStyle-viewer_1"]),
  $dispose: vi.fn(),
  clear: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn().mockResolvedValue(undefined),
  applyAllStylesFromState: vi.fn().mockResolvedValue(undefined),
  addDataStyle: vi.fn().mockResolvedValue(undefined),
  applyDefaultStyle: vi.fn().mockResolvedValue(undefined),
};
const basemapStoreMock = {
  $id: "basemap",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock.basemap),
  reset: vi.fn(),
  importStores: vi.fn().mockResolvedValue(undefined),
};
const cameraManagerStoreMock = {
  $id: "cameraManager",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock.cameraManager),
  reset: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn().mockResolvedValue(undefined),
};
const feedbackStoreMock = {
  add_success: vi.fn(),
  add_warning: vi.fn(),
  add_error: vi.fn(),
};

const viewerCallMock = vi.fn().mockResolvedValue(undefined);

// What the hybrid viewer mock reads of a snapshot
const hybridViewerSnapshotSchema = z.object({
  zScale: z.number().optional(),
  camera_options: z.record(z.string(), z.unknown()).optional(),
});

const hybridViewerStoreMock = {
  $id: "hybridViewer-viewer_1",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock["hybridViewer-viewer_1"]),
  $dispose: vi.fn(),
  clear: vi.fn(),
  initHybridViewer: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn((saved: unknown) => {
    const snapshot = hybridViewerSnapshotSchema.parse(saved ?? {});
    if (snapshot.zScale !== undefined) {
      hybridViewerStoreMock.setZScaling(snapshot.zScale);
    }
    if (snapshot.camera_options) {
      viewerCallMock({
        schema: { $id: "opengeodeweb_viewer.viewer.update_camera" },
        params: { camera_options: snapshot.camera_options },
      });
      hybridViewerStoreMock.remoteRender();
    }
  }),
  addItem: vi.fn().mockResolvedValue(undefined),
  applyAllFiltersFromState: vi.fn().mockResolvedValue(undefined),
  remoteRender: vi.fn(),
  setZScaling: vi.fn(),
};

const crsStoreMock = {
  $id: "crs",
  snapshotVersion: 1,
  exportStores: vi.fn().mockResolvedValue(snapshotMock.crs),
  reset: vi.fn(),
  importStores: vi.fn(),
};

const importMocks: ProjectImportMocks = {
  snapshot: snapshotMock,
  viewerStore: viewerStoreMock,
  viewerCall: viewerCallMock,
  treeviewStore: treeviewStoreMock,
  dataStore: dataStoreMock,
  dataStyleStore: dataStyleStoreMock,
  hybridViewerStore: hybridViewerStoreMock,
  basemapStore: basemapStoreMock,
  crsStore: crsStoreMock,
  backStore: backStoreMock,
  cameraManagerStore: cameraManagerStoreMock,
  feedbackStore: feedbackStoreMock,
};

// Clears the calls of every store mock between tests
function clearProjectMocks(): void {
  const storesList: Record<string, unknown>[] = [
    backStoreMock,
    viewerStoreMock,
    treeviewStoreMock,
    dataStoreMock,
    dataStyleStoreMock,
    hybridViewerStoreMock,
    basemapStoreMock,
    cameraManagerStoreMock,
    feedbackStoreMock,
    crsStoreMock,
  ];
  for (const store of storesList) {
    const values = Object.values(store);
    for (const value of values) {
      if (vi.isMockFunction(value)) {
        value.mockClear();
      }
    }
  }
  viewerCallMock.mockClear();
}

// Proxies rather than spreads `navigator` so its prototype (and the private fields some getters, like `userAgent`, rely on) stays intact; only `locks` is overridden.
function stubNavigatorLockProxy(): void {
  const mockLockRequest = vi
    .fn()
    .mockImplementation(
      async (name: string, task: (lock: { name: string }) => unknown) => await task({ name }),
    );

  vi.stubGlobal(
    "navigator",
    new Proxy(navigator, {
      get(target, prop): unknown {
        if (prop === "locks") {
          return { request: mockLockRequest };
        }
        return Reflect.get(target, prop, target);
      },
    }),
  );
}

export {
  backStoreMock,
  basemapStoreMock,
  cameraManagerStoreMock,
  clearProjectMocks,
  crsStoreMock,
  dataStoreMock,
  dataStyleStoreMock,
  exportProjectBlob,
  feedbackStoreMock,
  hybridViewerStoreMock,
  importMocks,
  infraStoreMock,
  stubNavigatorLockProxy,
  treeviewStoreMock,
  viewerCallMock,
  viewerStoreMock,
};
