// oxlint-disable vitest/require-mock-type-parameters
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  clearProjectMocks,
  crsStoreMock,
  dataStoreMock,
  stubNavigatorLockProxy,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import { importProject } from "@ogw_front/composables/project_manager";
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
vi.mock(import("@ogw_front/stores/app") as Promise<unknown>, async () => {
  const replacement = await import("@ogw_tests/unit/helpers/project_manager_modules");
  return replacement;
});

vi.stubGlobal("useAppStore", () => ({
  exportStores: vi.fn(() => ({ projectName: "mockedProject" })),
}));

stubNavigatorLockProxy();

describe("projectManager composable crs", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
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
});
