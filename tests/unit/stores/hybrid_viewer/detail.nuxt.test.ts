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
  entrySourcesOf,
  lightViewablesOf,
  refineSceneItem,
} from "@ogw_internal/stores/hybrid_viewer/detail";
import { dataLightViewablesDb } from "@ogw_internal/database/accessors.js";
import { getComponentLightViewables } from "@ogw_internal/stores/data/model/light_viewables";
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

    await refineSceneItem(MODEL_ID, { isInScene: () => true, rebuild });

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

    await refineSceneItem(MESH_ID, { isInScene: () => true, rebuild });

    await expect(getLightViewable(MESH_ID)).resolves.toBe("detail");
    await expect(lightViewablesOf(MESH_ID, false)).resolves.toStrictEqual({ [MESH_ID]: "detail" });
    expect(rebuild).toHaveBeenCalledWith(MESH_ID);
  });

  test("a model without stored detail shows its bounding box", async () => {
    await expect(lightViewablesOf(MODEL_ID, true)).resolves.toStrictEqual({ [MODEL_ID]: "box" });
  });

  test("a data removed during the request is left alone", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem(MESH_ID, { isInScene: () => false, rebuild });

    await expect(getLightViewable(MESH_ID)).resolves.toBe("box");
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

    await expect(getLightViewable(MESH_ID)).resolves.toBe("second");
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

    await expect(getLightViewable(MESH_ID)).resolves.toBe("box");
    expect(rebuild).not.toHaveBeenCalled();
  });

  test("an answer cancelled while it is stored does not rebuild", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ binary_light_viewable: "detail" });
    // The mesh already holds its bounding box: storing the answer updates it
    const cancelWhileStored = vi.fn<() => void>().mockImplementation(() => {
      cancelRefine(MESH_ID);
    });
    dataLightViewablesDb().hook("updating", cancelWhileStored);
    const rebuild = vi.fn<(dataId: string) => Promise<void>>().mockResolvedValue();

    await refineSceneItem(MESH_ID, { isInScene: () => true, rebuild });
    dataLightViewablesDb().hook("updating").unsubscribe(cancelWhileStored);

    expect(rebuild).not.toHaveBeenCalled();
  });

  test("the sources of an entry read its item once", async () => {
    const item = vi.spyOn(useDataStore(), "item");

    await entrySourcesOf(MODEL_ID);

    expect(item.mock.calls).toStrictEqual([[MODEL_ID]]);
  });
});
