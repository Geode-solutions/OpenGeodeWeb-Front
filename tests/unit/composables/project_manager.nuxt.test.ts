// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters, eslint/max-lines
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

import { exportProject, importProject } from "@ogw_front/composables/project_manager";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { appMode } from "@ogw_shared/app_mode";
import backSchemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Constants
const PANEL_WIDTH = 300;
const Z_SCALE = 1.5;
const FOCAL_POINT1 = 1;
const FOCAL_POINT2 = 2;
const FOCAL_POINT3 = 3;
const FOCAL_POINT = [FOCAL_POINT1, FOCAL_POINT2, FOCAL_POINT3];
const VIEW_UP1 = 0;
const VIEW_UP2 = 1;
const VIEW_UP3 = 0;
const VIEW_UP = [VIEW_UP1, VIEW_UP2, VIEW_UP3];
const POSITION1 = 10;
const POSITION2 = 11;
const POSITION3 = 12;
const POSITION = [POSITION1, POSITION2, POSITION3];
const VIEW_ANGLE = 30;
const CLIPPING_RANGE1 = 0.1;
const CLIPPING_RANGE2 = 1000;
const CLIPPING_RANGE = [CLIPPING_RANGE1, CLIPPING_RANGE2];
const POINT_SIZE = 2;
const VIEWER_CALL_COUNT = 1;

// Snapshot
const snapshotMock = {
  crs: { projectCrs: { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" } },
  data: {
    items: [
      {
        data_id: "abc123",
        geode_id: "11111111-1111-1111-1111-111111111111",
        viewer_object_type: "mesh",
        geode_object_type: "PointSet2D",
        native_file: "native.ext",
        viewable_file: "viewable.ext",
        name: "My Data",
        binary_light_viewable: "VGxpZ2h0RGF0YQ==",
      },
    ],
  },
  treeview: {
    isAdditionnalTreeDisplayed: false,
    panelWidth: PANEL_WIDTH,
    model_id: "",
    isTreeCollection: false,
    selectedTree: undefined,
    selectionIds: [],
  },
  dataStyle: {
    styles: {
      abc123: {
        points: {
          visibility: true,
          coloring: {
            active: "color",
            color: { red: 255, green: 255, blue: 255, alpha: 1 },
            vertex: undefined,
          },
          size: POINT_SIZE,
        },
      },
    },
  },
  basemap: { maps: ["satellite"] },
  cameraManager: { positions: [] },
  hybridViewer: {
    zScale: Z_SCALE,
    camera_options: {
      focal_point: FOCAL_POINT,
      view_up: VIEW_UP,
      position: POSITION,
      view_angle: VIEW_ANGLE,
      clipping_range: CLIPPING_RANGE,
    },
  },
};

const exportProjectBlob = new Blob(["veasecontent"], { type: "application/octet-stream" });

const backStoreMock = {
  request: vi.fn(async ({ schema }: { schema: { $id: string } }) => {
    await Promise.resolve();
    if (schema.$id === backSchemas.opengeodeweb_back.export_project.$id) {
      return exportProjectBlob;
    }
    return { snapshot: snapshotMock };
  }),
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
const treeviewStoreMock = {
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
  $dispose: vi.fn(),
  clear: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn().mockResolvedValue(undefined),
  applyAllStylesFromState: vi.fn().mockResolvedValue(undefined),
  addDataStyle: vi.fn().mockResolvedValue(undefined),
  applyDefaultStyle: vi.fn().mockResolvedValue(undefined),
};
const basemapStoreMock = {
  reset: vi.fn(),
  importStores: vi.fn().mockResolvedValue(undefined),
};
const cameraManagerStoreMock = {
  reset: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn().mockResolvedValue(undefined),
};
const feedbackStoreMock = {
  add_success: vi.fn(),
  add_error: vi.fn(),
};

const viewer_call_mock_fn = vi.fn().mockResolvedValue(undefined);

interface HybridViewerSnapshot {
  zScale?: number;
  camera_options?: Record<string, unknown>;
}

const hybridViewerStoreMock = {
  $dispose: vi.fn(),
  clear: vi.fn(),
  initHybridViewer: vi.fn().mockResolvedValue(undefined),
  importStores: vi.fn((snapshot?: HybridViewerSnapshot) => {
    if (snapshot?.zScale !== undefined) {
      hybridViewerStoreMock.setZScaling(snapshot.zScale);
    }
    if (snapshot?.camera_options) {
      viewer_call_mock_fn({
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

// MOCKS
vi.mock(import("@ogw_internal/utils/viewer_call"), () => ({
  viewer_call: viewer_call_mock_fn,
}));

vi.mock(import("js-file-download"), () => ({
  default: vi.fn((): void => undefined),
}));
vi.mock(import("@ogw_front/stores/infra") as Promise<unknown>, () => ({
  useInfraStore: (): typeof infraStoreMock => infraStoreMock,
}));
vi.mock(import("@ogw_front/stores/viewer") as Promise<unknown>, () => ({
  useViewerStore: (): typeof viewerStoreMock => viewerStoreMock,
}));
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, () => ({
  useTreeviewStore: (): typeof treeviewStoreMock => treeviewStoreMock,
}));
vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, () => ({
  useDataStore: (): typeof dataStoreMock => dataStoreMock,
}));
vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, () => ({
  useDataStyleStore: (): typeof dataStyleStoreMock => dataStyleStoreMock,
}));
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, () => ({
  useHybridViewerStore: (): typeof hybridViewerStoreMock => hybridViewerStoreMock,
}));
vi.mock(import("@ogw_front/stores/basemap") as Promise<unknown>, () => ({
  useBasemapStore: (): typeof basemapStoreMock => basemapStoreMock,
}));
vi.mock(import("@ogw_front/stores/camera_manager") as Promise<unknown>, () => ({
  useCameraManagerStore: (): typeof cameraManagerStoreMock => cameraManagerStoreMock,
}));
vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, () => ({
  useBackStore: (): typeof backStoreMock => backStoreMock,
}));
vi.mock(import("@ogw_front/stores/feedback") as Promise<unknown>, () => ({
  useFeedbackStore: (): typeof feedbackStoreMock => feedbackStoreMock,
}));
const crsStoreMock = {
  reset: vi.fn(),
  importStores: vi.fn(),
};
vi.mock(import("@ogw_front/stores/crs") as Promise<unknown>, () => ({
  useCrsStore: (): typeof crsStoreMock => crsStoreMock,
}));
const appStoreMock = {
  exportStores: vi.fn(() => ({ projectName: "mockedProject" })),
  unregisterStore: vi.fn(),
};

vi.mock(import("@ogw_front/stores/app") as Promise<unknown>, () => ({
  useAppStore: (): typeof appStoreMock => appStoreMock,
}));

vi.stubGlobal("useAppStore", () => ({
  exportStores: vi.fn(() => ({ projectName: "mockedProject" })),
}));

const mockLockRequest = vi
  .fn()
  .mockImplementation(
    async (name: string, task: (lock: { name: string }) => unknown) => await task({ name }),
  );

// Proxies rather than spreads `navigator` so its prototype (and the private fields some getters, like `userAgent`, rely on) stays intact; only `locks` is overridden.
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

function verifyViewerCalls(): void {
  expect(viewerStoreMock.ws_connect).toHaveBeenCalledWith();
  expect(viewer_call_mock_fn).toHaveBeenCalledTimes(VIEWER_CALL_COUNT);
}

function verifyStoreImports(): void {
  expect(treeviewStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.treeview);
  expect(dataStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.data);
  expect(hybridViewerStoreMock.initHybridViewer).toHaveBeenCalledWith();
  expect(hybridViewerStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.hybridViewer);
  expect(hybridViewerStoreMock.setZScaling).toHaveBeenCalledWith(Z_SCALE);
}

// The tools are applied once the styles are
function verifyFiltersReplay(): void {
  expect(hybridViewerStoreMock.applyAllFiltersFromState).toHaveBeenCalledAfter(
    dataStyleStoreMock.applyAllStylesFromState,
  );
}

function verifyBasemap(): void {
  // The previous project's basemap is forgotten with the viewer, then the style is restored
  expect(basemapStoreMock.reset).toHaveBeenCalledWith();
  expect(basemapStoreMock.reset).toHaveBeenCalledBefore(basemapStoreMock.importStores);
  expect(basemapStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.basemap);
}

// The camera positions of the previous project are forgotten, then those of the project are loaded
function verifyCameraManager(): void {
  expect(cameraManagerStoreMock.reset).toHaveBeenCalledBefore(cameraManagerStoreMock.importStores);
  expect(cameraManagerStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.cameraManager);
}

function verifyDataManagement(): void {
  expect(dataStyleStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.dataStyle);
  expect(dataStyleStoreMock.applyAllStylesFromState).toHaveBeenCalledWith();
  expect(dataStoreMock.registerObject).toHaveBeenCalledWith("abc123", "My Data");
  expect(dataStoreMock.addItem).toHaveBeenCalledWith(snapshotMock.data.items[0]);
  expect(treeviewStoreMock.addItem).toHaveBeenCalledWith(
    "PointSet2D",
    "My Data",
    "abc123",
    "11111111-1111-1111-1111-111111111111",
    "mesh",
  );
}

function verifyRemaining(): void {
  expect(hybridViewerStoreMock.addItem).toHaveBeenCalledWith("abc123");
  expect(dataStyleStoreMock.addDataStyle).toHaveBeenCalledWith("abc123", "PointSet2D");
  expect(dataStyleStoreMock.applyDefaultStyle).toHaveBeenCalledWith("abc123");
  expect(hybridViewerStoreMock.remoteRender).toHaveBeenCalledWith();
  expect(feedbackStoreMock.add_success).toHaveBeenCalledWith("Project imported successfully");
}

describe("projectManager composable (compact)", () => {
  beforeEach(() => {
    setupActivePinia();
    // oxlint-disable-next-line eslint/id-length -- mirrors the real ofetch/vitest API field name (`ok`/`fn`)
    const storesList: Record<string, ReturnType<typeof vi.fn>>[] = [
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
        if (typeof value === "function" && typeof value.mockClear === "function") {
          value.mockClear();
        }
      }
    }
    viewer_call_mock_fn.mockClear();
  });

  test("exportProject", async () => {
    const { default: fileDownload } = await import("js-file-download");

    await exportProject();

    expect(backStoreMock.request).toHaveBeenCalledWith({
      schema: backSchemas.opengeodeweb_back.export_project,
      params: { snapshot: { projectName: "mockedProject" }, filename: "project.vease" },
    });
    expect(fileDownload).toHaveBeenCalledWith(exportProjectBlob, "project.vease");
    expect(feedbackStoreMock.add_success).toHaveBeenCalledWith("Project exported successfully");
  });

  test("importProjectFile with snapshot - Viewer and Stores", async () => {
    const file = new File(['{"dataBase":{"db":{}}}'], "project.vease", {
      type: "application/json",
    });

    await importProject(file);

    expect(backStoreMock.request).toHaveBeenCalledWith({
      schema: backSchemas.opengeodeweb_back.import_project,
      // oxlint-disable-next-line no-unsafe-assignment -- expect.any(FormData) is untyped by design, this is a vitest matcher not a real body.
      params: expect.any(FormData),
    });

    verifyViewerCalls();
    verifyStoreImports();
    verifyBasemap();
    verifyCameraManager();
    verifyFiltersReplay();
  });

  test("importProjectFile with snapshot - Data and Rendering", async () => {
    const file = new File(['{"dataBase":{"db":{}}}'], "project.vease", {
      type: "application/json",
    });

    await importProject(file);

    verifyDataManagement();
    verifyRemaining();
  });

  test("importProjectFile restores the project crs once the data are imported", async () => {
    const file = new File(['{"dataBase":{"db":{}}}'], "project.vease", {
      type: "application/json",
    });

    await importProject(file);

    expect(crsStoreMock.importStores).toHaveBeenCalledWith(snapshotMock.crs);

    const dataOrder = Math.min(...dataStoreMock.importStores.mock.invocationCallOrder);

    expect(Math.min(...crsStoreMock.reset.mock.invocationCallOrder)).toBeLessThan(dataOrder);
    // Once every data item is added: partial data would make the project crs follow them
    expect(Math.min(...crsStoreMock.importStores.mock.invocationCallOrder)).toBeGreaterThan(
      Math.max(...dataStoreMock.addItem.mock.invocationCallOrder),
    );
  });

  // Data items are added after the store imports: the snapshot keeps their original dates
  test("importProjectFile without project crs takes the one of the oldest saved data", async () => {
    const file = new File(['{"dataBase":{"db":{}}}'], "project.vease", {
      type: "application/json",
    });
    const { crs, data } = snapshotMock;
    const savedItems = data.items;
    const utm = { authority: "EPSG", code: "32631", name: "WGS 84 / UTM zone 31N" };
    const lambert = { authority: "EPSG", code: "2154", name: "RGF93 v1 / Lambert-93" };
    Reflect.deleteProperty(snapshotMock, "crs");
    data.items = mockAs<typeof savedItems>([
      { ...savedItems[0], crs: utm, created_at: "2026-01-02T00:00:00.000Z" },
      { ...savedItems[0], data_id: "older", crs: lambert, created_at: "2026-01-01T00:00:00.000Z" },
    ]);
    try {
      await importProject(file);
    } finally {
      Object.assign(snapshotMock, { crs });
      data.items = savedItems;
    }

    expect(crsStoreMock.importStores).toHaveBeenCalledWith({ projectCrs: lambert });
  });
});
