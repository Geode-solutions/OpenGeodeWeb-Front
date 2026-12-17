import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { LINE, MODEL_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightModelPointsVisibility } from "@ogw_internal/stores/data_style/light/model/points/visibility";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

// Its own id: the styles cache empties only once the database is observed cleared
const POINTED_MODEL = "pointed-model";

const modelSources: EntrySources = {
  lightViewables: { [SURFACE]: lightViewableAlongZ([0, 1]), [LINE]: lightViewableAlongZ([2, 3]) },
  hidden: new Set(),
  isModel: true,
  types: { [SURFACE]: "Surface", [LINE]: "Line" },
};

describe("light model points visibility", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
  });

  test("the model points visibility shows the points drawn over the light actor", () => {
    const setPointsVisibility = vi.spyOn(useHybridViewerStore("viewer_1"), "setPointsVisibility");

    useLightModelPointsVisibility("viewer_1").setModelPointsLightVisibility(MODEL_ID, true);

    expect(setPointsVisibility.mock.calls).toStrictEqual([[MODEL_ID, true]]);
  });

  test("the light model points visibility is the one of the points drawn over it", async () => {
    await useHybridViewerScene("viewer_1").addItem(MODEL_ID);

    useLightModelPointsVisibility("viewer_1").setModelPointsLightVisibility(MODEL_ID, true);

    expect(useLightModelPointsVisibility("viewer_1").modelPointsLightVisibility(MODEL_ID)).toBe(
      true,
    );
  });

  test("a model enters the light view with its stored points visibility", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(POINTED_MODEL, {
      points: { visibility: true },
    });

    await useHybridViewerScene("viewer_1").addItem(POINTED_MODEL);

    expect(
      useLightModelPointsVisibility("viewer_1").modelPointsLightVisibility(POINTED_MODEL),
    ).toBe(true);
  });
});
