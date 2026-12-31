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
import { projectArchive, projectFile, storeSnapshots } from "@ogw_tests/unit/helpers/project_file";
import type { ChosenArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { importProject } from "@ogw_front/composables/project_manager";
import { registerCoreStoreMocks } from "@ogw_tests/unit/helpers/project_manager_app";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { setupActivePinia } from "@ogw_tests/utils";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";
import { useViewersStore } from "@ogw_front/stores/viewers";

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

describe("projectManager composable crs", () => {
  beforeEach(() => {
    setupActivePinia();
    clearProjectMocks();
    registerCoreStoreMocks();
  });

  // The new viewer would look at the map of the previous project
  test("resetProject forgets the chosen area before it opens the new viewer", async () => {
    const crsStore = Object.assign(crsStoreMock, { chosenArea: chosenArea() });
    const areas: (ChosenArea | undefined)[] = [];
    vi.spyOn(useViewersStore(), "resetViewers").mockImplementationOnce(async () => {
      areas.push(crsStore.chosenArea);
      await Promise.resolve();
      return "viewer_1";
    });

    await resetProject();

    expect(areas).toStrictEqual([undefined]);
  });

  test("importProjectFile restores the project crs once the data are imported", async () => {
    const file = await projectArchive(projectFile(storeSnapshots(snapshotMock)));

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
