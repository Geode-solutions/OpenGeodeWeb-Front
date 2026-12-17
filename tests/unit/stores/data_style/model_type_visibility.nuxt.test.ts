import { MODEL_ID, SURFACE, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { hiddenComponentIds } from "@ogw_internal/stores/data_style/light/model/hidden_components";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

describe("model component visibility in the light view", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
    await useDataStore().addItem(model);
    await useDataStore().addComponents(model);
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.({});
    });
  });

  test("hiding components hides their light actors too", async () => {
    const setComponentsVisibility = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setComponentsVisibility")
      .mockReturnValue();

    await useRemoteModelCommonStyle("viewer_1").setModelTypeRemoteVisibility(
      MODEL_ID,
      [SURFACE],
      false,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.visibility,
    );

    expect(setComponentsVisibility.mock.calls).toStrictEqual([[MODEL_ID, [SURFACE], false]]);
  });

  test("the hidden components are read from their stored style", async () => {
    vi.spyOn(useHybridViewerStore("viewer_1"), "setComponentsVisibility").mockReturnValue();

    await useRemoteModelCommonStyle("viewer_1").setModelTypeRemoteVisibility(
      MODEL_ID,
      [SURFACE],
      false,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.visibility,
    );

    await expect(hiddenComponentIds("viewer_1", MODEL_ID)).resolves.toStrictEqual(
      new Set([SURFACE]),
    );
  });
});
