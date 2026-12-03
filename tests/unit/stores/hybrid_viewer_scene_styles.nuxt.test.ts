import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { LINE, MESH_ID, MODEL_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import {
  LINES_DEFAULT_COLOR,
  POINTS_DEFAULT_SIZE,
} from "@ogw_front/utils/default_styles/constants";
import { RGB_MAX, drawnCellColors, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useModelComponentStyleMutations } from "@ogw_internal/stores/data_style/remote/model/common_mutations";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const LINES_GREY = LINES_DEFAULT_COLOR.red;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };

const POINT_SIZE = 4;
// Its own id: the styles cache empties only once the database is observed cleared
const SIZED_MODEL = "sized-model";
const LINE_WIDTH = 3;

const meshSources: EntrySources = {
  lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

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

  test("a model's corners take its points size, its lines stay one pixel wide", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();

    await scene.addItem(MODEL_ID);

    const property = requireEntry(scene.hybridDb[MODEL_ID]).actor.getProperty();

    expect([property.getPointSize(), property.getLineWidth()]).toStrictEqual([
      POINTS_DEFAULT_SIZE,
      1,
    ]);
  });

  test("a model's stored points size is drawn", async () => {
    await useDataStyleState().mutateStyle(SIZED_MODEL, { points: { size: POINT_SIZE } });
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();

    await scene.addItem(SIZED_MODEL);

    expect(requireEntry(scene.hybridDb[SIZED_MODEL]).actor.getProperty().getPointSize()).toBe(
      POINT_SIZE,
    );
  });

  test("a points size set in the viewer applies to the model actor", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();
    await scene.addItem(MODEL_ID);

    scene.setPointSize(MODEL_ID, POINT_SIZE);

    expect(requireEntry(scene.hybridDb[MODEL_ID]).actor.getProperty().getPointSize()).toBe(
      POINT_SIZE,
    );
  });

  test("a mesh is drawn with the color and opacity of its main element", async () => {
    await useDataStyleState().mutateStyle(MESH_ID, {
      polygons: { coloring: { constant: SEE_THROUGH_RED } },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene();

    await scene.addItem(MESH_ID);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);

    expect(drawnCellColors(entry)).toStrictEqual([[RGB_MAX, 0, 0]]);
    expect(entry.actor.getProperty().getOpacity()).toBe(HALF);
  });

  test("components recolored in the viewer are recolored in the light view", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene();
    await scene.addItem(MODEL_ID);

    scene.setComponentsColors(MODEL_ID, { [LINE]: RED });

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))[1]).toStrictEqual([
      RGB_MAX,
      0,
      0,
    ]);
  });

  test("a mesh takes the color, opacity, point size and line width set in the viewer", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene();
    await scene.addItem(MESH_ID);

    scene.setMeshColor(MESH_ID, SEE_THROUGH_RED);
    scene.setPointSize(MESH_ID, POINT_SIZE);
    scene.setLineWidth(MESH_ID, LINE_WIDTH);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);
    const property = entry.actor.getProperty();

    expect(drawnCellColors(entry)).toStrictEqual([[RGB_MAX, 0, 0]]);
    expect([property.getOpacity(), property.getPointSize(), property.getLineWidth()]).toStrictEqual(
      [HALF, POINT_SIZE, LINE_WIDTH],
    );
  });

  test("an opacity set in the viewer applies to the mesh actor", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene();
    await scene.addItem(MESH_ID);

    scene.setOpacity(MESH_ID, HALF);

    expect(requireEntry(scene.hybridDb[MESH_ID]).actor.getProperty().getOpacity()).toBe(HALF);
  });

  test("styles of data out of the light view are ignored", () => {
    const scene = useHybridViewerScene();

    scene.setComponentsColors(MODEL_ID, { [LINE]: RED });
    scene.setMeshColor(MESH_ID, RED);
    scene.setOpacity(MESH_ID, HALF);
    scene.setPointSize(MESH_ID, POINT_SIZE);
    scene.setLineWidth(MESH_ID, LINE_WIDTH);

    expect(scene.hybridDb).toStrictEqual({});
  });
});
