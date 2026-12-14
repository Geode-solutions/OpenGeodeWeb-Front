import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { LINE, MODEL_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightModelEdgesVisibility } from "@ogw_internal/stores/data_style/light/model/edges/visibility";
import { useLightModelEdgesWidth } from "@ogw_internal/stores/data_style/light/model/edges/width";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const WIDTH = 3;
// Its own id: the styles cache empties only once the database is observed cleared
const EDGED_MODEL = "edged-model";

const modelSources: EntrySources = {
  lightViewables: { [SURFACE]: lightViewableAlongZ([0, 1]), [LINE]: lightViewableAlongZ([2, 3]) },
  hidden: new Set(),
  isModel: true,
  types: { [SURFACE]: "Surface", [LINE]: "Line" },
};

describe("light model edges", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
  });

  test("the model edges visibility shows the edges of the light actor", () => {
    const setEdgesVisibility = vi.spyOn(useHybridViewerStore("viewer_1"), "setEdgesVisibility");

    useLightModelEdgesVisibility("viewer_1").setModelEdgesLightVisibility(MODEL_ID, true);

    expect(setEdgesVisibility.mock.calls).toStrictEqual([[MODEL_ID, true]]);
  });

  test("the model edges width is the line width of the light actor", () => {
    const setLineWidth = vi.spyOn(useHybridViewerStore("viewer_1"), "setLineWidth");

    useLightModelEdgesWidth("viewer_1").setModelEdgesLightWidth(MODEL_ID, WIDTH);

    expect(setLineWidth.mock.calls).toStrictEqual([[MODEL_ID, WIDTH]]);
  });

  test("the light model edges visibility and width are the ones of the light actor", async () => {
    await useHybridViewerScene("viewer_1").addItem(MODEL_ID);

    useLightModelEdgesVisibility("viewer_1").setModelEdgesLightVisibility(MODEL_ID, true);
    useLightModelEdgesWidth("viewer_1").setModelEdgesLightWidth(MODEL_ID, WIDTH);

    expect([
      useLightModelEdgesVisibility("viewer_1").modelEdgesLightVisibility(MODEL_ID),
      useLightModelEdgesWidth("viewer_1").modelEdgesLightWidth(MODEL_ID),
    ]).toStrictEqual([true, WIDTH]);
  });

  test("a model enters the light view with its stored edges style", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(EDGED_MODEL, {
      edges: { visibility: true, width: WIDTH },
    });

    await useHybridViewerScene("viewer_1").addItem(EDGED_MODEL);

    expect([
      useLightModelEdgesVisibility("viewer_1").modelEdgesLightVisibility(EDGED_MODEL),
      useLightModelEdgesWidth("viewer_1").modelEdgesLightWidth(EDGED_MODEL),
    ]).toStrictEqual([true, WIDTH]);
  });
});
