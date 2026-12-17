// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { harmonizeCrs, importWorkflow } from "@ogw_front/utils/import_workflow";
import { mockImportStores, stubData } from "@ogw_tests/unit/helpers/import_workflow";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import type { useProjectCrs } from "@ogw_front/composables/project_crs";

interface ProjectCrsModule {
  useProjectCrs: typeof useProjectCrs;
}

vi.setConfig({ testTimeout: 10_000 });

const harmonizeImportedCrs = vi.hoisted(() => vi.fn());
vi.mock(import("@ogw_front/composables/project_crs"), () => ({
  useProjectCrs: vi.fn().mockReturnValue({ harmonizeImportedCrs, adoptProjectCrs: vi.fn() }),
}));

describe("import workflow crs harmonization", () => {
  setupActivePinia();

  beforeEach(() => {
    harmonizeImportedCrs.mockReset().mockResolvedValue(undefined);
    useCrsStore().projectCrs = undefined;
  });

  test("harmonizes the imported data with the project crs read before the import", async () => {
    const { request } = mockImportStores();
    request.mockResolvedValueOnce({
      data: [{ id: "new", name: "new", viewer_object_type: "mesh" }],
    });
    stubData(["old"], ["old", "new"]);
    const crs = { authority: "EPSG", code: "2193", name: "NZGD2000" };
    useCrsStore().projectCrs = crs;

    await importWorkflow([{ filename: "new.vtu", geode_object_type: "TetrahedralSolid3D" }]);

    expect(harmonizeImportedCrs).toHaveBeenCalledExactlyOnceWith(["new"], crs);
  });

  test("harmonizes what was imported when a file fails", async () => {
    const { request } = mockImportStores();
    request
      .mockResolvedValueOnce({ data: [{ id: "ok", name: "ok", viewer_object_type: "mesh" }] })
      .mockRejectedValueOnce(new Error("cannot load"));
    stubData([], ["ok"]);

    await expect(
      importWorkflow([
        { filename: "ok.vtu", geode_object_type: "TetrahedralSolid3D" },
        { filename: "broken.vtu", geode_object_type: "TetrahedralSolid3D" },
      ]),
    ).rejects.toThrow("1 file(s) could not be imported");

    expect(harmonizeImportedCrs).toHaveBeenCalledWith(["ok"], undefined);
  });

  test("a failed harmonization is only logged", async () => {
    harmonizeImportedCrs.mockRejectedValueOnce(new Error("crs"));

    await expect(harmonizeCrs(["new"], undefined)).resolves.toBeUndefined();
  });

  test("does nothing without a project crs", async () => {
    const { request } = mockImportStores();
    request.mockResolvedValueOnce({
      data: [{ id: "new", name: "new", viewer_object_type: "mesh" }],
    });
    stubData([], ["new"]);
    const actual = await vi.importActual<ProjectCrsModule>("@ogw_front/composables/project_crs");
    harmonizeImportedCrs.mockImplementation(actual.useProjectCrs().harmonizeImportedCrs);
    const addSnackbar = vi.spyOn(useFeedbackStore(), "add_warning");

    await importWorkflow([{ filename: "new.vtu", geode_object_type: "TetrahedralSolid3D" }]);
    await vi.waitFor(() => {
      expect(harmonizeImportedCrs).toHaveBeenCalledExactlyOnceWith(["new"], undefined);
    });

    expect(request).toHaveBeenCalledExactlyOnceWith(expect.anything());
    expect(addSnackbar).not.toHaveBeenCalled();
  });
});
