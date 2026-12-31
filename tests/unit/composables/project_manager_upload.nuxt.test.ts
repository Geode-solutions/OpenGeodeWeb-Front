// oxlint-disable vitest/require-mock-type-parameters
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  backStoreMock,
  clearProjectMocks,
  feedbackStoreMock,
  importMocks,
  stubNavigatorLockProxy,
  viewerStoreMock,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import {
  damagedArchive,
  projectArchive,
  projectFile,
  storeSnapshots,
} from "@ogw_tests/unit/helpers/project_file";
import {
  verifyProjectRefused,
  verifyProjectUntouched,
} from "@ogw_tests/unit/helpers/project_import";
import { importProject } from "@ogw_front/composables/project_manager";
import { registerCoreStoreMocks } from "@ogw_tests/unit/helpers/project_manager_app";
import { setupActivePinia } from "@ogw_tests/utils";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";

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
stubNavigatorLockProxy();
vi.setConfig({ testTimeout: 10_000 });

async function archive(name?: string): Promise<File> {
  const file = await projectArchive(projectFile(storeSnapshots(snapshotMock)), name);
  return file;
}

describe("projectManager composable upload", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
    registerCoreStoreMocks();
  });

  test("uploads the project as project.vease", async () => {
    const file = await archive("model.vease");

    await importProject(file);

    expect(backStoreMock.upload).toHaveBeenCalledExactlyOnceWith(expect.any(File));
    expect(backStoreMock.upload.mock.calls[0]?.[0]).toMatchObject({
      name: "project.vease",
      size: file.size,
    });
  });

  test("uploads the project before the reset, then imports it", async () => {
    await importProject(await archive());

    expect(backStoreMock.upload).toHaveBeenCalledBefore(viewerStoreMock.ws_connect);
    expect(viewerStoreMock.ws_connect).toHaveBeenCalledBefore(backStoreMock.request);
  });

  test("leaves the open project as is when the upload fails", async () => {
    const error = new Error("chunk refused");
    backStoreMock.upload.mockRejectedValueOnce(error);

    await expect(importProject(await archive())).rejects.toBe(error);

    verifyProjectUntouched(importMocks);
  });

  test("refuses an archive with a damaged entry, without touching anything", async () => {
    const file = await damagedArchive(projectFile(storeSnapshots(snapshotMock)));

    await expect(importProject(file)).rejects.toThrow("Not a valid project file.");

    verifyProjectRefused(importMocks);
  });

  test("imports a project named only with non-Latin characters", async () => {
    await importProject(await archive("模型.vease"));

    expect(backStoreMock.upload.mock.calls[0]?.[0].name).toBe("project.vease");
    expect(feedbackStoreMock.add_success).toHaveBeenCalledWith("Project imported successfully");
  });
});
