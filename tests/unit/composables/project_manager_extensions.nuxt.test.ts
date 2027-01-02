// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { consola } from "consola";

// Local imports
import {
  FOO_VERSION,
  fooEntry,
  notesStore,
  projectWithFoo,
} from "@ogw_tests/unit/helpers/extension_stores";
import {
  clearProjectMocks,
  feedbackStoreMock,
  importMocks,
  stubNavigatorLockProxy,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import { exportProject, importProject } from "@ogw_front/composables/project_manager";
import {
  exportedSnapshot,
  registerCoreStoreMocks,
} from "@ogw_tests/unit/helpers/project_manager_app";
import { projectArchive, projectFile, storeSnapshots } from "@ogw_tests/unit/helpers/project_file";
import { ProjectFileError } from "@ogw_front/utils/project_file/errors";
import { markLoaded } from "@ogw_tests/unit/helpers/loaded_extensions";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { setupActivePinia } from "@ogw_tests/utils";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";
import { useAppStore } from "@ogw_front/stores/app";
import { verifyProjectUntouched } from "@ogw_tests/unit/helpers/project_import";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("@ogw_internal/utils/viewer_call") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});
vi.mock(import("js-file-download"), () => ({
  default: vi.fn<() => void>(() => undefined),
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
vi.mock(import("@ogw_front/stores/topography") as Promise<unknown>, async () => {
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

describe("projectManager composable extension stores", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
    registerCoreStoreMocks();
  });

  test("saves an enabled extension under its id", async () => {
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notesStore({ items: [1] }));

    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", {
      foo: { version: FOO_VERSION, stores: { notes: { version: 1, state: { items: [1] } } } },
    });
  });

  test("restores an enabled extension after the core stores", async () => {
    const notes = notesStore();
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notes);

    await importProject(await projectWithFoo({ items: ["saved"] }));

    expect(notes.importStores).toHaveBeenCalledExactlyOnceWith({ items: ["saved"] });
    expect(feedbackStoreMock.add_warning).not.toHaveBeenCalled();

    const [notesOrder = 0] = notes.importStores.mock.invocationCallOrder;
    const dataOrders = importMocks.dataStore.importStores.mock.invocationCallOrder;

    expect(Math.max(...dataOrders)).toBeLessThan(notesOrder);
  });

  test("keeps the saved state of an extension disabled after the load", async () => {
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notesStore());

    await importProject(await projectWithFoo());
    useAppStore().setExtensionEnabled("foo", false);
    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", { foo: fooEntry() });
  });

  test("keeps the saved state of an extension installed after the load", async () => {
    await importProject(await projectWithFoo());
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notesStore());
    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", { foo: fooEntry() });
  });

  test("keeps the saved state when a restore fails", async () => {
    const notes = notesStore();
    notes.importStores.mockRejectedValue(new Error("broken"));
    vi.spyOn(consola, "error").mockReturnValue(undefined);
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notes);

    await importProject(await projectWithFoo());
    await exportProject();

    expect(feedbackStoreMock.add_error).toHaveBeenCalledWith(
      0,
      "",
      "Project import",
      '"notes" could not be restored',
    );
    expect(exportedSnapshot()).toHaveProperty("extensions", { foo: fooEntry() });
  });

  test("refuses a project with a newer extension store", async () => {
    const newer = { version: FOO_VERSION, stores: { notes: { version: 2, state: {} } } };
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notesStore());
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock), { foo: newer }));

    await expect(importProject(file)).rejects.toThrow(ProjectFileError);

    verifyProjectUntouched(importMocks);
  });

  test("clears the extension stores on reset, a disabled extension too", async () => {
    const notes = notesStore();
    markLoaded("foo");
    useAppStore().registerExtensionStore("foo", FOO_VERSION, notes);
    useAppStore().setExtensionEnabled("foo", false);

    const withoutExtensions = await projectArchive(projectFile(storeSnapshots(snapshotMock)));
    await importProject(withoutExtensions);

    expect(notes.clear).toHaveBeenCalledExactlyOnceWith();
  });

  test("resets the saved entries of the previous project when a store cannot be cleared", async () => {
    const notes = notesStore();
    notes.clear.mockRejectedValue(new Error("broken"));
    vi.spyOn(consola, "error").mockReturnValue(undefined);
    useAppStore().registerExtensionStore("bar", FOO_VERSION, notes);
    await importProject(await projectWithFoo());

    await expect(resetProject()).resolves.toBeUndefined();

    await exportProject();

    expect(feedbackStoreMock.add_error).toHaveBeenCalledWith(
      0,
      "",
      "Project reset",
      '"notes" could not be cleared',
    );
    expect(exportedSnapshot()).toHaveProperty("extensions", {});
  });

  test("clears carried extension data when another project is loaded", async () => {
    const withFoo = await projectWithFoo();
    const withoutExtensions = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

    await importProject(withFoo);
    await importProject(withoutExtensions);
    await exportProject();

    expect(exportedSnapshot()).toHaveProperty("extensions", {});
  });
});
