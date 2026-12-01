// oxlint-disable vitest/require-mock-type-parameters
// Third party imports
import { type Mock, describe, expect, test, vi } from "vitest";

// Local imports
import { importFile, importWorkflow } from "@ogw_front/utils/import_workflow";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { applyTimeSeriesWorkflow } from "@ogw_front/utils/time_series_workflow";
import { reloadObject } from "@ogw_front/utils/reload_object";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useScenesStore } from "@ogw_front/stores/scenes";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

// Scene 1 is shown, without asking the viewer
function showScene(): void {
  useScenesStore().$patch((state) => {
    state.scenes = [{ id: "scene_1", name: "Scene 1", view_id: "view_scene_1" }];
    state.contents = { scene_1: ["brep_id"] };
  });
}

function setup(): {
  calls: string[];
  request: Mock;
  applyDefaultStyle: Mock;
  addDataStyle: Mock;
  remoteRender: Mock;
  addHybridItem: Mock;
} {
  showScene();
  const calls: string[] = [];
  const backStore = useBackStore();
  const dataStore = useDataStore();
  const dataStyleStore = useDataStyleStore("scene_1");
  const hybridViewerStore = useHybridViewerStore("scene_1");
  const request = vi.fn().mockResolvedValue({ id: "brep_id", viewer_object_type: "model" });
  const applyDefaultStyle = vi.fn().mockImplementation(() => {
    calls.push("style");
    return [];
  });
  const addDataStyle = vi.fn();
  const remoteRender = vi.fn();
  const addHybridItem = vi.fn().mockImplementation(() => {
    calls.push("hybrid");
  });
  backStore.request = mockAs<typeof backStore.request>(request);
  dataStore.item = mockAs<typeof dataStore.item>(
    vi.fn().mockResolvedValue({ id: "brep_id", name: "cube" }),
  );
  dataStore.deregisterObject = mockAs<typeof dataStore.deregisterObject>(
    vi.fn().mockImplementation(() => {
      calls.push("deregister");
    }),
  );
  dataStore.registerObject = mockAs<typeof dataStore.registerObject>(
    vi.fn().mockImplementation(() => {
      calls.push("register");
    }),
  );
  const viewerStore = useViewerStore();
  viewerStore.request = mockAs<typeof viewerStore.request>(vi.fn(() => calls.push("add_to_scene")));
  dataStyleStore.applyDefaultStyle =
    mockAs<typeof dataStyleStore.applyDefaultStyle>(applyDefaultStyle);
  dataStyleStore.addDataStyle = mockAs<typeof dataStyleStore.addDataStyle>(addDataStyle);
  hybridViewerStore.remoteRender = mockAs<typeof hybridViewerStore.remoteRender>(remoteRender);
  hybridViewerStore.addItem = mockAs<typeof hybridViewerStore.addItem>(addHybridItem);
  return { calls, request, applyDefaultStyle, addDataStyle, remoteRender, addHybridItem };
}

describe("apply time series workflow", () => {
  setupActivePinia();

  test("keeps the id and re-applies the stored style", async () => {
    const { calls, request, applyDefaultStyle, remoteRender } = setup();

    const id = await applyTimeSeriesWorkflow("time_series.pvd", "brep_id");

    expect(id).toBe("brep_id");
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ params: { id: "brep_id", filename: "time_series.pvd" } }),
    );
    // The geometry is unchanged: the local actor (and the camera) are kept
    expect(calls).toStrictEqual(["deregister", "register", "add_to_scene", "style"]);
    expect(applyDefaultStyle).toHaveBeenCalledWith("brep_id");
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("does not reset the style", async () => {
    const { addDataStyle } = setup();

    await applyTimeSeriesWorkflow("time_series.pvd", "brep_id");

    expect(addDataStyle).not.toHaveBeenCalled();
  });
});

describe("reload object", () => {
  setupActivePinia();

  test("re-registers the object with its stored style", async () => {
    const { calls, request, applyDefaultStyle, remoteRender } = setup();

    await reloadObject("brep_id");

    expect(request).not.toHaveBeenCalled();
    expect(calls).toStrictEqual(["deregister", "register", "add_to_scene", "style"]);
    expect(applyDefaultStyle).toHaveBeenCalledWith("brep_id");
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("rebuilds the local actor when the geometry moved", async () => {
    const { calls } = setup();

    await reloadObject("brep_id", { rebuildActor: true });

    expect(calls).toStrictEqual(["deregister", "register", "add_to_scene", "hybrid", "style"]);
  });
});

describe("import workflow", () => {
  setupActivePinia();

  test("a failing file does not prevent the others from being imported", async () => {
    const { request, remoteRender } = setup();
    request.mockRejectedValueOnce(new Error("cannot load")).mockResolvedValueOnce({
      data: [{ id: "model.og_brep", name: "model", viewer_object_type: "mesh" }],
    });
    const dataStore = useDataStore();
    dataStore.addItem = mockAs<typeof dataStore.addItem>(vi.fn().mockResolvedValue(undefined));
    dataStore.fetchIsViewable = mockAs<typeof dataStore.fetchIsViewable>(
      vi.fn().mockResolvedValue(false),
    );

    await expect(
      importWorkflow(
        [
          { filename: "broken.vtu", geode_object_type: "TetrahedralSolid3D" },
          { filename: "model.og_brep", geode_object_type: "BRep" },
        ],
        "scene_1",
      ),
    ).rejects.toThrow("1 file(s) could not be imported");
    expect(dataStore.addItem).toHaveBeenCalledWith(
      expect.objectContaining({ data_id: "model.og_brep" }),
    );
    expect(remoteRender).toHaveBeenCalledWith();
  });

  test("flattens the ids of every object imported from every file", async () => {
    const { request } = setup();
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

    const ids = await importWorkflow(
      [
        { filename: "first.vtu", geode_object_type: "TetrahedralSolid3D" },
        { filename: "second.vtu", geode_object_type: "TetrahedralSolid3D" },
      ],
      "scene_1",
    );

    expect(ids).toStrictEqual(["first_a", "first_b", "second"]);
  });

  test("resets and renders every scene linked on content to the import scene", async () => {
    setup().request.mockResolvedValueOnce({
      data: [{ id: "model.og_brep", name: "model", viewer_object_type: "mesh" }],
    });
    useScenesStore().$patch((state) => {
      state.scenes.push({ id: "scene_2", name: "Scene 2", view_id: "view_scene_2" });
      state.contents.scene_2 = [];
      state.links = [{ id: "link_1", sceneIds: ["scene_1", "scene_2"], channels: ["content"] }];
    });
    const viewers = ["scene_1", "scene_2"].map((id) => {
      const store = useHybridViewerStore(id);
      store.resetCamera = mockAs<typeof store.resetCamera>(vi.fn());
      store.remoteRender = mockAs<typeof store.remoteRender>(vi.fn());
      return store;
    });
    useDataStore().addItem = mockAs<ReturnType<typeof useDataStore>["addItem"]>(
      vi.fn().mockImplementation(() => {
        for (const store of viewers) {
          store.hybridDb["model.og_brep"] = mockAs<(typeof store.hybridDb)[string]>({});
        }
      }),
    );

    await importWorkflow([{ filename: "model.og_brep", geode_object_type: "BRep" }], "scene_1");

    for (const store of viewers) {
      expect(store.resetCamera).toHaveBeenCalledWith();
      expect(store.remoteRender).toHaveBeenCalledWith();
    }
  });
});

describe("import file", () => {
  setupActivePinia();

  test("imports every object of the file, in the response order", async () => {
    const { request } = setup();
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

    const ids = await importFile("several.vtp", "PolygonalSurface3D", "scene_1");

    expect(ids).toStrictEqual(["surface", "curve"]);
    expect(dataStore.addItem).toHaveBeenCalledWith(expect.objectContaining({ data_id: "surface" }));
    expect(dataStore.addItem).toHaveBeenCalledWith(expect.objectContaining({ data_id: "curve" }));
  });
});
