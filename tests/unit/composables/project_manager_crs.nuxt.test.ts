// oxlint-disable vitest/require-mock-type-parameters
// oxlint-disable vitest/expect-expect
// oxlint-disable jest/prefer-ending-with-an-expect

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { AREA, BOUNDS, chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import {
  basemapStoreMock,
  clearProjectMocks,
  crsStoreMock,
  dataStoreMock,
  feedbackStoreMock,
  stubNavigatorLockProxy,
} from "@ogw_tests/unit/helpers/project_manager_mocks";
import { projectArchive, projectFile, storeSnapshots } from "@ogw_tests/unit/helpers/project_file";
import type { ChosenArea } from "@ogw_front/stores/crs_helpers/chosen_area";
import { UTM } from "@ogw_tests/unit/helpers/crs";
import { importProject } from "@ogw_front/composables/project_manager";
import { registerCoreStoreMocks } from "@ogw_tests/unit/helpers/project_manager_app";
import { resetProject } from "@ogw_front/composables/project_manager_helpers/reset";
import { setupActivePinia } from "@ogw_tests/utils";
import { snapshotMock } from "@ogw_tests/unit/helpers/project_manager_snapshot";
import { useBackStore } from "@ogw_front/stores/back";
import { useChooseLocation } from "@ogw_front/composables/choose_location";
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

  // Forgetting the area schedules a rebuild, which would discard the old map from a released viewer
  test("resetProject forgets the basemap before the new viewer, and once the data are cleared", async () => {
    const steps: string[] = [];
    basemapStoreMock.reset.mockImplementation(() => {
      steps.push("basemap");
    });
    vi.spyOn(useViewersStore(), "resetViewers").mockImplementationOnce(async () => {
      steps.push("viewers");
      await Promise.resolve();
      return "viewer_1";
    });
    crsStoreMock.reset.mockImplementationOnce(() => {
      steps.push("crs");
    });

    await resetProject();
    basemapStoreMock.reset.mockReset();

    expect(steps).toStrictEqual(["basemap", "viewers", "crs", "basemap"]);
  });

  test("resetProject goes on when a viewer cannot be closed, and tells it", async () => {
    vi.spyOn(useViewersStore(), "closeEveryViewer").mockRejectedValueOnce(
      new AggregateError([], "Some viewers could not be disposed"),
    );

    await resetProject();

    expect(crsStoreMock.reset).toHaveBeenCalledWith();
    expect(feedbackStoreMock.add_error).toHaveBeenCalledExactlyOnceWith(
      expect.anything(),
      "closing of the viewers",
      expect.anything(),
      "Some viewers could not be disposed",
    );
  });

  test("resetProject ignores the answer of a place still being chosen", async () => {
    const crsStore = Object.assign(crsStoreMock, { setChosenArea: vi.fn() });
    const answer = Promise.withResolvers<unknown>();
    vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    const chosen = useChooseLocation().chooseLocation(AREA);

    await resetProject();
    answer.resolve({ crs: UTM, bounds: BOUNDS });
    await chosen;

    expect(crsStore.setChosenArea).not.toHaveBeenCalled();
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
