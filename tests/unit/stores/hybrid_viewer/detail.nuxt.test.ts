import {
  BLOCK,
  LINE,
  MESH_ID,
  MODEL_ID,
  SURFACE,
  mesh,
  model,
  modelDetail,
} from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  cancelRefine,
  entrySourcesOf,
  lightViewablesOf,
  refineSceneItem,
} from "@ogw_internal/stores/hybrid_viewer/detail";
import {
  getComponentLightViewables,
  setComponentLightViewables,
} from "@ogw_internal/stores/data/model/light_viewables";
import { dataLightViewablesDb } from "@ogw_internal/database/accessors.js";
import { getLightViewable } from "@ogw_internal/stores/data/light_viewable";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useDataStore } from "@ogw_front/stores/data";

vi.setConfig({ testTimeout: 10_000 });

describe("detailed light viewables", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStore = useDataStore();
    await dataStore.clear();
    await dataStore.addItem(model);
    await dataStore.addComponents(model);
    await dataStore.addItem(mesh);
  });

  test("a model stores one light viewable per component, then is rebuilt", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue(modelDetail);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem("viewer_1", MODEL_ID, { isInScene: () => true, rebuild });

    await expect(getComponentLightViewables(MODEL_ID)).resolves.toStrictEqual({
      [SURFACE]: "surface light",
      [LINE]: "line light",
    });
    expect(rebuild).toHaveBeenCalledWith(MODEL_ID);
    await expect(lightViewablesOf(MODEL_ID, true)).resolves.toStrictEqual({
      [SURFACE]: "surface light",
      [LINE]: "line light",
    });
  });

  test("a mesh replaces its light viewable, then is rebuilt", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem("viewer_1", MESH_ID, { isInScene: () => true, rebuild });

    await expect(getLightViewable(MESH_ID)).resolves.toBe("detail");
    await expect(lightViewablesOf(MESH_ID, false)).resolves.toStrictEqual({ [MESH_ID]: "detail" });
    expect(rebuild).toHaveBeenCalledWith(MESH_ID);
  });

  test("a model without stored detail shows its bounding box", async () => {
    await expect(lightViewablesOf(MODEL_ID, true)).resolves.toStrictEqual({ [MODEL_ID]: "box" });
  });

  test("a data removed from the viewer during the request is not rebuilt", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem("viewer_1", MESH_ID, { isInScene: () => false, rebuild });

    expect(rebuild).not.toHaveBeenCalled();
  });

  test("the viewers showing a data share one request, then each rebuilds", async () => {
    const answer = Promise.withResolvers<unknown>();
    const request = vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();
    const options = { isInScene: (): boolean => true, rebuild };

    const first = refineSceneItem("viewer_1", MESH_ID, options);
    const second = refineSceneItem("viewer_2", MESH_ID, options);
    answer.resolve({ binary_light_viewable: "detail" });
    await Promise.all([first, second]);

    expect(request).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ params: { id: MESH_ID } }),
    );
    await expect(getLightViewable(MESH_ID)).resolves.toBe("detail");
    expect(rebuild.mock.calls).toStrictEqual([[MESH_ID], [MESH_ID]]);
  });

  test("a refine overtaken by a newer one in the same viewer does not rebuild", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();
    const options = { isInScene: (): boolean => true, rebuild };

    await Promise.all([
      refineSceneItem("viewer_1", MESH_ID, options),
      refineSceneItem("viewer_1", MESH_ID, options),
    ]);

    expect(rebuild.mock.calls).toStrictEqual([[MESH_ID]]);
  });

  test("a cancelled request is ignored", async () => {
    const answer = Promise.withResolvers<unknown>();
    vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    const pending = refineSceneItem("viewer_1", MESH_ID, { isInScene: () => true, rebuild });
    cancelRefine("viewer_1", MESH_ID);
    answer.resolve({ binary_light_viewable: "stale" });
    await pending;

    await expect(getLightViewable(MESH_ID)).resolves.toBe("box");
    expect(rebuild).not.toHaveBeenCalled();
  });

  test("an answer cancelled while it is stored does not rebuild", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    // The mesh already holds its bounding box: storing the answer updates it
    const cancelWhileStored = vi.fn<() => void>().mockImplementation(() => {
      cancelRefine("viewer_1", MESH_ID);
    });
    dataLightViewablesDb().hook("updating", cancelWhileStored);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem("viewer_1", MESH_ID, { isInScene: () => true, rebuild });
    dataLightViewablesDb().hook("updating").unsubscribe(cancelWhileStored);

    expect(rebuild).not.toHaveBeenCalled();
  });

  // The last part drawn shows where a block lies on its surfaces: the block, as in the viewer
  test("the parts of a model are drawn by type, its blocks last", async () => {
    await setComponentLightViewables(MODEL_ID, [
      { geode_id: BLOCK, binary_light_viewable: "block light" },
      ...modelDetail.mesh_components,
    ]);

    const { lightViewables } = await entrySourcesOf("viewer_1", MODEL_ID);

    expect(Object.keys(lightViewables)).toStrictEqual([LINE, SURFACE, BLOCK]);
  });

  test("the sources of an entry read its item once", async () => {
    const item = vi.spyOn(useDataStore(), "item");

    await entrySourcesOf("viewer_1", MODEL_ID);

    expect(item.mock.calls).toStrictEqual([[MODEL_ID]]);
  });
});
