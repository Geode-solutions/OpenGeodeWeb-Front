// Only ever fires now that tests are .ts; asks every bare `vi.fn()` mock to carry an explicit call-signature type parameter. Real value for a handful of mocks, but for the many plain mock objects across this test suite it would mean guessing a signature that's already implied by how the mock is used (risking a type that quietly doesn't match, which defeats the point) rather than deriving it from each real function - left off rather than doing that at scale.
// oxlint-disable vitest/require-mock-type-parameters
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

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
  exportedSnapshot,
  registerCoreStoreMocks,
} from "@ogw_tests/unit/helpers/project_manager_app";
import {
  notAProjectFile,
  projectArchive,
  projectFile,
  storeSnapshots,
  unreadableFile,
} from "@ogw_tests/unit/helpers/project_file";
import {
  verifyBasemap,
  verifyCameraManager,
  verifyDataManagement,
  verifyFiltersReplay,
  verifyProjectUntouched,
  verifyRemaining,
  verifyRestoredOnce,
  verifyStoreImports,
  verifyViewerCalls,
} from "@ogw_tests/unit/helpers/project_import";
import { NOT_A_PROJECT } from "@ogw_front/utils/project_file/check";
import backSchemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { setupActivePinia } from "@ogw_tests/utils";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";

const NEWER_PROJECT =
  "This project was saved by a newer version of the app (project format 2); this app supports up to 1.";
const fooExtension = { version: "1.0.0", stores: { store: { version: 1, state: { key: 1 } } } };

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
stubNavigatorLockProxy();

describe("projectManager composable (compact)", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
    registerCoreStoreMocks();
  });

  test("exports the envelope", async () => {
    const { default: fileDownload } = await import("js-file-download");

    await exportProject();

    expect(backStoreMock.request).toHaveBeenCalledWith({
      schema: backSchemas.opengeodeweb_back.export_project,
      // oxlint-disable-next-line no-unsafe-assignment -- expect.objectContaining is untyped by design, this is a vitest matcher not a real body.
      params: expect.objectContaining({ filename: "project.vease" }),
    });
    expect(exportedSnapshot()).toMatchObject({
      projectVersion: 1,
      stores: { data: { version: 1, state: snapshotMock.data } },
      extensions: {},
    });
    expect(fileDownload).toHaveBeenCalledWith(exportProjectBlob, "project.vease");
    expect(feedbackStoreMock.add_success).toHaveBeenCalledWith("Project exported successfully");
  });

  test("loads a current project - Viewer and Stores", async () => {
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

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
    verifyRestoredOnce(importMocks);
  });

  test("loads a current project - Data and Rendering", async () => {
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

    await importProject(file);

    verifyDataManagement(importMocks);
    verifyRemaining(importMocks);
  });

  test("loads a current project without warning about restored stores", async () => {
    const warn = vi.spyOn(consola, "warn").mockReturnValue(undefined);
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

    await importProject(file);

    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining("Stores not found"));

    warn.mockRestore();
  });

  test("refuses a newer project without touching anything", async () => {
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock), {}, 2));

    await expect(importProject(file)).rejects.toThrow(NEWER_PROJECT);

    verifyProjectUntouched(importMocks);

    expect(feedbackStoreMock.add_error).toHaveBeenCalledWith(
      0,
      "",
      "Project import",
      NEWER_PROJECT,
    );
  });

  test.each([
    ["not a zip", undefined],
    ["a zip without snapshot.json", { "project.db": "" }],
    ["a snapshot.json that is not JSON", { "snapshot.json": "{", "project.db": "" }],
    [
      "a zip with snapshot.json but no project.db",
      { "snapshot.json": JSON.stringify(projectFile()) },
    ],
  ])("refuses what is not a project: %s", async (_name, entries) => {
    const file = await notAProjectFile(entries);

    await expect(importProject(file)).rejects.toThrow(NOT_A_PROJECT);

    verifyProjectUntouched(importMocks);

    expect(feedbackStoreMock.add_error).toHaveBeenCalledWith(
      0,
      "",
      "Project import",
      NOT_A_PROJECT,
    );
  });

  test("lets an unreadable file's error through, untouched", async () => {
    const error = new Error("disk");

    await expect(importProject(unreadableFile(error))).rejects.toBe(error);

    verifyProjectUntouched(importMocks);

    expect(feedbackStoreMock.add_error).not.toHaveBeenCalled();
  });

  test("carries inactive extension data through load and save", async () => {
    const extensions = { foo: fooExtension };
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock), extensions));

    await importProject(file);
    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", extensions);
    expect(feedbackStoreMock.add_warning).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('"foo"'),
    );
  });

  test("clears carried extension data when another project is loaded", async () => {
    const withFoo = await projectArchive(
      projectFile(storeSnapshots(snapshotMock), { foo: fooExtension }),
    );
    const withoutExtensions = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

    await importProject(withFoo);
    await importProject(withoutExtensions);
    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", {});
  });
});
