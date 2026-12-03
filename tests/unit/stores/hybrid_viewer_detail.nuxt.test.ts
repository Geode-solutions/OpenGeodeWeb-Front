import {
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
  lightViewablesOf,
  refineSceneItem,
} from "@ogw_internal/stores/hybrid_viewer/detail";
import { getComponentLightViewables } from "@ogw_internal/stores/data/model/light_viewables";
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

    await refineSceneItem(MODEL_ID, { isInScene: () => true, rebuild });

    await expect(getComponentLightViewables(MODEL_ID)).resolves.toStrictEqual({
      [SURFACE]: "surface light",
      [LINE]: "line light",
    });
    expect(rebuild).toHaveBeenCalledWith(MODEL_ID);
    await expect(lightViewablesOf(MODEL_ID)).resolves.toStrictEqual({
      [SURFACE]: "surface light",
      [LINE]: "line light",
    });
  });

  test("a mesh replaces its light viewable, then is rebuilt", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem(MESH_ID, { isInScene: () => true, rebuild });

    const refined = await useDataStore().item(MESH_ID);

    expect(refined.binary_light_viewable).toBe("detail");
    await expect(lightViewablesOf(MESH_ID)).resolves.toStrictEqual({ [MESH_ID]: "detail" });
    expect(rebuild).toHaveBeenCalledWith(MESH_ID);
  });

  test("a model without stored detail shows its bounding box", async () => {
    await expect(lightViewablesOf(MODEL_ID)).resolves.toStrictEqual({ [MODEL_ID]: "box" });
  });

  test("a data removed during the request is left alone", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem(MESH_ID, { isInScene: () => false, rebuild });

    const untouched = await useDataStore().item(MESH_ID);

    expect(untouched.binary_light_viewable).toBe("box");
    expect(rebuild).not.toHaveBeenCalled();
  });

  test("an answer overtaken by a newer request is ignored", async () => {
    const firstAnswer = Promise.withResolvers<unknown>();
    vi.spyOn(useBackStore(), "request")
      .mockReturnValueOnce(firstAnswer.promise)
      .mockResolvedValueOnce({ binary_light_viewable: "second" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();
    const options = { isInScene: (): boolean => true, rebuild };

    const first = refineSceneItem(MESH_ID, options);
    await refineSceneItem(MESH_ID, options);
    firstAnswer.resolve({ binary_light_viewable: "first" });
    await first;
    const refined = await useDataStore().item(MESH_ID);

    expect(refined.binary_light_viewable).toBe("second");
    expect(rebuild.mock.calls).toStrictEqual([[MESH_ID]]);
  });

  test("a cancelled request is ignored", async () => {
    const answer = Promise.withResolvers<unknown>();
    vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    const pending = refineSceneItem(MESH_ID, { isInScene: () => true, rebuild });
    cancelRefine(MESH_ID);
    answer.resolve({ binary_light_viewable: "stale" });
    await pending;
    const untouched = await useDataStore().item(MESH_ID);

    expect(untouched.binary_light_viewable).toBe("box");
    expect(rebuild).not.toHaveBeenCalled();
  });

  test("an answer cancelled while it is stored does not rebuild", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const dataStore = useDataStore();
    const updateItem = dataStore.updateItem.bind(dataStore);
    vi.spyOn(dataStore, "updateItem").mockImplementation(async (...args) => {
      cancelRefine(MESH_ID);
      await updateItem(...args);
    });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem(MESH_ID, { isInScene: () => true, rebuild });

    expect(rebuild).not.toHaveBeenCalled();
  });
});
