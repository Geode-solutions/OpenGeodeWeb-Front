import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { LINE, MESH_ID, MODEL_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { RGB_MAX, drawnCellColors, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { LINES_DEFAULT_COLOR } from "@ogw_front/utils/default_styles/constants";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleState } from "@ogw_internal/stores/data_style/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useModelComponentStyleMutations } from "@ogw_internal/stores/data_style/model/common_mutations";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const LINES_GREY = LINES_DEFAULT_COLOR.red;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };

const modelSources: EntrySources = {
  lightViewables: { [SURFACE]: lightViewableAlongZ([0, 1]), [LINE]: lightViewableAlongZ([2, 3]) },
  hidden: new Set(),
  isModel: true,
  types: { [SURFACE]: "Surface", [LINE]: "Line" },
};

describe("hybrid scene styles", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene().clear();
    await useDataStyleStore().clear();
    vi.mocked(entrySourcesOf).mockReset();
  });

  test("a model is drawn with the colors of its components", async () => {
    await useModelComponentStyleMutations().mutateComponentStyle(MODEL_ID, SURFACE, {
      coloring: { constant: RED },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();

    await scene.addItem(MODEL_ID);

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))).toStrictEqual([
      [RGB_MAX, 0, 0],
      [LINES_GREY, LINES_GREY, LINES_GREY],
    ]);
  });

  test("a color stored while the geometry loads is drawn", async () => {
    const sources = Promise.withResolvers<EntrySources>();
    vi.mocked(entrySourcesOf).mockReturnValueOnce(sources.promise);
    const scene = useHybridViewerScene();

    const adding = scene.addItem(MODEL_ID);
    await useModelComponentStyleMutations().mutateComponentStyle(MODEL_ID, LINE, {
      coloring: { constant: RED },
    });
    sources.resolve(modelSources);
    await adding;

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))[1]).toStrictEqual([
      RGB_MAX,
      0,
      0,
    ]);
  });

  test("a model is drawn with points and lines one pixel wide", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();

    await scene.addItem(MODEL_ID);

    const property = requireEntry(scene.hybridDb[MODEL_ID]).actor.getProperty();

    expect([property.getPointSize(), property.getLineWidth()]).toStrictEqual([1, 1]);
  });

  test("a mesh is drawn with the color and opacity of its main element", async () => {
    await useDataStyleState().mutateStyle(MESH_ID, {
      polygons: { coloring: { constant: SEE_THROUGH_RED } },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
      hidden: new Set(),
      isModel: false,
      types: {},
    });
    const scene = useHybridViewerScene();

    await scene.addItem(MESH_ID);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);

    expect(drawnCellColors(entry)).toStrictEqual([[RGB_MAX, 0, 0]]);
    expect(entry.actor.getProperty().getOpacity()).toBe(HALF);
  });
});
