import { LINE, MODEL_ID, SURFACE, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useRemoteModelCommonStyle } from "@ogw_internal/stores/data_style/remote/model/common";
import { useRemoteModelPointsSizeStyle } from "@ogw_internal/stores/data_style/remote/model/points/size";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

vi.setConfig({ testTimeout: 10_000 });

const POINT_SIZE = 4;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };

describe("model style changes reach the light view", () => {
  setupActivePinia();

  let viewerResponse: unknown = {};

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
    await useDataStore().addItem(model);
    await useDataStore().addComponents(model);
    viewerResponse = {};
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.(viewerResponse);
    });
  });

  test("a constant color of components recolors their light parts", async () => {
    const setComponentsColors = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setComponentsColors")
      .mockReturnValue();
    viewerResponse = { colors: [] };

    await useRemoteModelCommonStyle("viewer_1").setModelTypeRemoteColor(
      MODEL_ID,
      [SURFACE],
      RED,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.color,
    );

    expect(setComponentsColors.mock.calls).toStrictEqual([[MODEL_ID, { [SURFACE]: RED }]]);
  });

  test("random colors recolor each component with its own color", async () => {
    const setComponentsColors = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setComponentsColors")
      .mockReturnValue();
    viewerResponse = {
      colors: [
        { geode_id: SURFACE, color: GREEN },
        { geode_id: LINE, color: RED },
      ],
    };

    await useRemoteModelCommonStyle("viewer_1").setModelTypeRemoteColor(
      MODEL_ID,
      [SURFACE, LINE],
      undefined,
      viewer_schemas.opengeodeweb_viewer.model.surfaces.color,
      "random",
    );

    // One call for every component, so the light view renders once
    expect(setComponentsColors.mock.calls).toStrictEqual([
      [MODEL_ID, { [SURFACE]: GREEN, [LINE]: RED }],
    ]);
  });

  test("a model points size resizes the model's light corners", async () => {
    const setPointSize = vi
      .spyOn(useHybridViewerStore("viewer_1"), "setPointSize")
      .mockReturnValue();

    await useRemoteModelPointsSizeStyle("viewer_1").setModelPointsRemoteSize(MODEL_ID, POINT_SIZE);

    expect(setPointSize.mock.calls).toStrictEqual([[MODEL_ID, POINT_SIZE]]);
  });
});
