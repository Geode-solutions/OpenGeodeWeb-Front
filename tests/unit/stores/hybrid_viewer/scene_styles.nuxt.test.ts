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
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelComponentStyleMutations } from "@ogw_internal/stores/data_style/remote/model/common_mutations";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const LINES_GREY = LINES_DEFAULT_COLOR.red;
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const SEE_THROUGH_RED = { ...RED, alpha: HALF };
const HALF_ALPHA = 128;
// Its own id: the styles cache empties only once the database is observed cleared
const SEE_THROUGH_MODEL = "see-through-model";

const POINT_SIZE = 4;
// Its own id: the styles cache empties only once the database is observed cleared
const SIZED_MODEL = "sized-model";
const LINE_WIDTH = 3;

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
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
  });

  test("a model is drawn with the colors of its components", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(
      MODEL_ID,
      SURFACE,
      {
        coloring: { constant: RED },
      },
    );
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(MODEL_ID);

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))).toStrictEqual([
      [RGB_MAX, 0, 0, RGB_MAX],
      [LINES_GREY, LINES_GREY, LINES_GREY, RGB_MAX],
    ]);
  });

  test("a model component's opacity is drawn translucent", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(
      SEE_THROUGH_MODEL,
      SURFACE,
      {
        coloring: { constant: SEE_THROUGH_RED },
      },
    );
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(SEE_THROUGH_MODEL);

    const entry = requireEntry(scene.hybridDb[SEE_THROUGH_MODEL]);

    expect(drawnCellColors(entry)[0]).toStrictEqual([RGB_MAX, 0, 0, HALF_ALPHA]);
    expect(entry.actor.getIsOpaque()).toBe(false);
  });

  test("a color stored while the geometry loads is drawn", async () => {
    const sources = Promise.withResolvers<EntrySources>();
    vi.mocked(entrySourcesOf).mockReturnValueOnce(sources.promise);
    const scene = useHybridViewerScene("viewer_1");

    const adding = scene.addItem(MODEL_ID);
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(MODEL_ID, LINE, {
      coloring: { constant: RED },
    });
    sources.resolve(modelSources);
    await adding;

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))[1]).toStrictEqual([
      RGB_MAX,
      0,
      0,
      RGB_MAX,
    ]);
  });

  test("a model's corners take its points size, its lines stay one pixel wide", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(MODEL_ID);

    const property = requireEntry(scene.hybridDb[MODEL_ID]).actor.getProperty();

    expect([property.getPointSize(), property.getLineWidth()]).toStrictEqual([
      POINTS_DEFAULT_SIZE,
      1,
    ]);
  });

  test("a model's stored points size is drawn", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(SIZED_MODEL, {
      points: { size: POINT_SIZE },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(SIZED_MODEL);

    expect(requireEntry(scene.hybridDb[SIZED_MODEL]).actor.getProperty().getPointSize()).toBe(
      POINT_SIZE,
    );
  });

  test("a points size set in the viewer applies to the model actor", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MODEL_ID);

    scene.setPointSize(MODEL_ID, POINT_SIZE);

    expect(requireEntry(scene.hybridDb[MODEL_ID]).actor.getProperty().getPointSize()).toBe(
      POINT_SIZE,
    );
  });

  test("components recolored in the viewer are recolored in the light view", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MODEL_ID);

    scene.setComponentsColors(MODEL_ID, { [LINE]: RED });

    expect(drawnCellColors(requireEntry(scene.hybridDb[MODEL_ID]))[1]).toStrictEqual([
      RGB_MAX,
      0,
      0,
      RGB_MAX,
    ]);
  });

  test("a component made translucent in the viewer is drawn translucent", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MODEL_ID);

    scene.setComponentsColors(MODEL_ID, { [LINE]: SEE_THROUGH_RED });

    const entry = requireEntry(scene.hybridDb[MODEL_ID]);

    expect(drawnCellColors(entry)[1]).toStrictEqual([RGB_MAX, 0, 0, HALF_ALPHA]);
    expect(entry.actor.getIsOpaque()).toBe(false);
  });

  test("styles of data out of the light view are ignored", () => {
    const scene = useHybridViewerScene("viewer_1");

    scene.setComponentsColors(MODEL_ID, { [LINE]: RED });
    scene.setMeshColor(MESH_ID, RED);
    scene.setOpacity(MESH_ID, HALF);
    scene.setPointSize(MESH_ID, POINT_SIZE);
    scene.setLineWidth(MESH_ID, LINE_WIDTH);

    expect(scene.hybridDb).toStrictEqual({});
  });
});
