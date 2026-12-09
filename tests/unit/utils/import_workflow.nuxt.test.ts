// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { importFile, importWorkflow } from "@ogw_front/utils/import_workflow";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { applyTimeSeriesWorkflow } from "@ogw_front/utils/time_series_workflow";
import { reloadObject } from "@ogw_front/utils/reload_object";
import { setupImportWorkflow } from "@ogw_tests/unit/helpers/import_workflow";
import { useDataStore } from "@ogw_front/stores/data";

vi.setConfig({ testTimeout: 10_000 });

describe("apply time series workflow", () => {
  setupActivePinia();

  test("keeps the id and re-applies the stored style", async () => {
    const { calls, request, applyDefaultStyle, remoteRender } = setupImportWorkflow();

    const id = await applyTimeSeriesWorkflow("time_series.pvd", "brep_id");

    expect(id).toBe("brep_id");
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "brep_id", filename: "time_series.pvd" } }),
    );
    // The geometry is unchanged: the local actor (and the camera) are kept
    expect(calls).toStrictEqual(["deregister", "register", "style"]);
    expect(applyDefaultStyle).toHaveBeenCalledWith("brep_id");
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("does not reset the style", async () => {
    const { addDataStyle } = setupImportWorkflow();

    await applyTimeSeriesWorkflow("time_series.pvd", "brep_id");

    expect(addDataStyle).not.toHaveBeenCalled();
  });
});

describe("reload object", () => {
  setupActivePinia();

  test("re-registers the object with its stored style", async () => {
    const { calls, request, applyDefaultStyle, remoteRender } = setupImportWorkflow();

    await reloadObject("brep_id");

    expect(request).not.toHaveBeenCalled();
    expect(calls).toStrictEqual(["deregister", "register", "style"]);
    expect(applyDefaultStyle).toHaveBeenCalledWith("brep_id");
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("rebuilds the local actor when the geometry moved", async () => {
    const { calls } = setupImportWorkflow();

    await reloadObject("brep_id", { rebuildActor: true });

    expect(calls).toStrictEqual(["deregister", "register", "hybrid", "style"]);
  });
});

describe("import workflow", () => {
  setupActivePinia();

  test("a failing file does not prevent the others from being imported", async () => {
    const { request, remoteRender } = setupImportWorkflow();
    request.mockRejectedValueOnce(new Error("cannot load")).mockResolvedValueOnce({
      data: [{ id: "model.og_brep", name: "model", viewer_object_type: "mesh" }],
    });
    const dataStore = useDataStore();
    dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
    dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
      vi.fn().mockResolvedValue(false),
    );

    await expect(
      importWorkflow([
        { filename: "broken.vtu", geode_object_type: "TetrahedralSolid3D" },
        { filename: "model.og_brep", geode_object_type: "BRep" },
      ]),
    ).rejects.toThrow("1 file(s) could not be imported");
    expect(dataStore.addItem).toHaveBeenCalledWith(
      expect.objectContaining({ data_id: "model.og_brep" }),
    );
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("flattens the ids of every object imported from every file", async () => {
    const { request } = setupImportWorkflow();
    request
      .mockResolvedValueOnce({
        data: [
          { id: "first_a", name: "a", viewer_object_type: "mesh" },
          { id: "first_b", name: "b", viewer_object_type: "mesh" },
        ],
      })
      .mockResolvedValueOnce({ data: [{ id: "second", name: "c", viewer_object_type: "mesh" }] });
    const dataStore = useDataStore();
    dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
    dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
      vi.fn().mockResolvedValue(false),
    );

    const ids = await importWorkflow([
      { filename: "first.vtu", geode_object_type: "TetrahedralSolid3D" },
      { filename: "second.vtu", geode_object_type: "TetrahedralSolid3D" },
    ]);

    expect(ids).toStrictEqual(["first_a", "first_b", "second"]);
  });
});

describe("import file", () => {
  setupActivePinia();

  test("imports every object of the file, in the response order", async () => {
    const { request } = setupImportWorkflow();
    request.mockResolvedValueOnce({
      data: [
        { id: "surface", name: "surface", viewer_object_type: "mesh" },
        { id: "curve", name: "curve", viewer_object_type: "mesh" },
      ],
    });
    const dataStore = useDataStore();
    dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
    dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
      vi.fn().mockResolvedValue(false),
    );

    const ids = await importFile("several.vtp", "PolygonalSurface3D");

    expect(ids).toStrictEqual(["surface", "curve"]);
    expect(dataStore.addItem).toHaveBeenCalledWith(expect.objectContaining({ data_id: "surface" }));
    expect(dataStore.addItem).toHaveBeenCalledWith(expect.objectContaining({ data_id: "curve" }));
  });
});
