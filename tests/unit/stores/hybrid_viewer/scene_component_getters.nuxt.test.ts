import { BLOCK, LINE, MODEL_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 0.5 };
const ABSENT_COMPONENT = "absent-component";

const modelSources: EntrySources = {
  lightViewables: {
    [LINE]: lightViewableAlongZ([2, 3]),
    [SURFACE]: lightViewableAlongZ([0, 1]),
    [BLOCK]: lightViewableAlongZ([0, 1]),
  },
  hidden: new Set(),
  isModel: true,
  types: { [SURFACE]: "Surface", [LINE]: "Line", [BLOCK]: "Block" },
};

describe("hybrid scene component getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    await useHybridViewerScene("viewer_1").addItem(MODEL_ID);
  });

  test("a component's color is the one its light part is drawn in, without alpha", () => {
    const scene = useHybridViewerScene("viewer_1");

    scene.setComponentsColors(MODEL_ID, { [SURFACE]: RED });

    expect(scene.componentColor(MODEL_ID, SURFACE)).toStrictEqual({
      red: RGB_MAX,
      green: 0,
      blue: 0,
    });
  });

  test("a component's visibility is the one of its light part", () => {
    const scene = useHybridViewerScene("viewer_1");

    scene.setComponentsVisibility(MODEL_ID, [LINE], false);

    expect([
      scene.componentVisibility(MODEL_ID, LINE),
      scene.componentVisibility(MODEL_ID, SURFACE),
    ]).toStrictEqual([false, true]);
  });

  test("a block is recolored and hidden without its surfaces", () => {
    const scene = useHybridViewerScene("viewer_1");
    const surfaceColor = scene.componentColor(MODEL_ID, SURFACE);

    scene.setComponentsColors(MODEL_ID, { [BLOCK]: RED });
    scene.setComponentsVisibility(MODEL_ID, [BLOCK], false);

    expect(scene.componentColor(MODEL_ID, BLOCK)).toStrictEqual({
      red: RGB_MAX,
      green: 0,
      blue: 0,
    });
    expect(scene.componentColor(MODEL_ID, SURFACE)).toStrictEqual(surfaceColor);
    expect([
      scene.componentVisibility(MODEL_ID, BLOCK),
      scene.componentVisibility(MODEL_ID, SURFACE),
    ]).toStrictEqual([false, true]);
  });

  test("components out of the light view have no light styles", () => {
    const scene = useHybridViewerScene("viewer_1");

    expect([
      scene.componentColor(MODEL_ID, ABSENT_COMPONENT),
      scene.componentVisibility(MODEL_ID, ABSENT_COMPONENT),
      scene.componentColor("absent-model", SURFACE),
    ]).toStrictEqual([undefined, undefined, undefined]);
  });
});
