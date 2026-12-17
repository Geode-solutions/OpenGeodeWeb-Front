// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  backStoreMock,
  clearProjectMocks,
  exportProjectBlob,
  feedbackStoreMock,
  importMocks,
  stubNavigatorLockProxy,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import { exportProject, importProject } from "@ogw_front/composables/project_manager";
import {
  verifyBasemap,
  verifyCameraManager,
  verifyDataManagement,
  verifyFiltersReplay,
  verifyRemaining,
  verifyStoreImports,
  verifyViewerCalls,
} from "@ogw_tests/unit/helpers/project_import";
import backSchemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

import { setupActivePinia } from "@ogw_tests/utils";

vi.mock(import("@ogw_internal/utils/viewer_call") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("js-file-download"), () => ({
  default: vi.fn((): void => undefined),
}));
vi.mock(import("@ogw_front/stores/infra") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/viewer") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/treeview") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/data") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/data_style") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/hybrid_viewer") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/basemap") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/camera_manager") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/back") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/feedback") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/crs") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("@ogw_front/stores/app") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});

vi.stubGlobal("useAppStore", () => ({
  exportStores: vi.fn(() => ({ projectName: "mockedProject" })),
}));

stubNavigatorLockProxy();

describe("projectManager composable (compact)", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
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

    verifyViewerCalls(importMocks);
    verifyStoreImports(importMocks);
    verifyBasemap(importMocks);
    verifyCameraManager(importMocks);
    verifyFiltersReplay(importMocks);
  });

  test("importProjectFile with snapshot - Data and Rendering", async () => {
    const file = new File(['{"dataBase":{"db":{}}}'], "project.vease", {
      type: "application/json",
    });

    await importProject(file);

    verifyDataManagement(importMocks);
    verifyRemaining(importMocks);
  });
});
