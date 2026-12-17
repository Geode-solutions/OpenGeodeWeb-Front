import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { LINE, MESH_ID, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { RGB_MAX, drawnCellColors, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { attributeColoring } from "@ogw_tests/unit/helpers/attribute_coloring";
import { nextTick } from "vue";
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

const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
const BLUE_CELL = [0, 0, RGB_MAX, RGB_MAX];
const GREEN_CELL = [0, RGB_MAX, 0, RGB_MAX];
const WHITE_CELL = [RGB_MAX, RGB_MAX, RGB_MAX, RGB_MAX];
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const UNPUSHED_MESH = "unpushed-mesh";
const ATTRIBUTE_MESH = "attribute-mesh";
const ATTRIBUTE_MODEL = "attribute-model";
const RECOLORED_MODEL = "recolored-model";
const LOADED_MESH = "loaded-mesh";
const OTHER_LOADED_MESH = "other-loaded-mesh";
const UPLOADED_MODEL = "uploaded-model";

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

describe("light view restyled from the stored styles when pushed", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
  });

  test("a stored style no setter pushes leaves the light entry as drawn", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(UNPUSHED_MESH);

    await useRemoteDataStyleState("viewer_1").mutateStyle(UNPUSHED_MESH, {
      polygons: { coloring: attributeColoring("polygon", BLUE) },
    });
    await nextTick();

    expect(drawnCellColors(requireEntry(scene.hybridDb[UNPUSHED_MESH]))).toStrictEqual([
      WHITE_CELL,
    ]);
  });

  test("a restyled mesh colored by an attribute is drawn in its no-data color", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(ATTRIBUTE_MESH);
    await useRemoteDataStyleState("viewer_1").mutateStyle(ATTRIBUTE_MESH, {
      polygons: { coloring: attributeColoring("polygon", BLUE) },
    });

    scene.restyleItem(ATTRIBUTE_MESH);

    expect(drawnCellColors(requireEntry(scene.hybridDb[ATTRIBUTE_MESH]))).toStrictEqual([
      BLUE_CELL,
    ]);
  });

  test("a restyled model component colored by an attribute is drawn in its no-data color", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(ATTRIBUTE_MODEL);
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(
      ATTRIBUTE_MODEL,
      SURFACE,
      {
        coloring: attributeColoring("vertex", BLUE),
      },
    );

    scene.restyleItem(ATTRIBUTE_MODEL);

    expect(drawnCellColors(requireEntry(scene.hybridDb[ATTRIBUTE_MODEL]))[0]).toStrictEqual(
      BLUE_CELL,
    );
  });

  test("a restyled component back to a constant color is drawn in it", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(RECOLORED_MODEL);
    const mutations = useRemoteModelComponentStyleMutations("viewer_1");
    await mutations.mutateComponentStyle(RECOLORED_MODEL, SURFACE, {
      coloring: attributeColoring("vertex", BLUE),
    });
    scene.restyleItem(RECOLORED_MODEL);

    await mutations.mutateComponentStyle(RECOLORED_MODEL, SURFACE, {
      coloring: { active: "constant", constant: GREEN },
    });
    scene.restyleItem(RECOLORED_MODEL);

    expect(drawnCellColors(requireEntry(scene.hybridDb[RECOLORED_MODEL]))[0]).toStrictEqual(
      GREEN_CELL,
    );
  });

  test("restyling every item draws each entry with its stored style", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(LOADED_MESH);
    await scene.addItem(OTHER_LOADED_MESH);
    const dataStyleState = useRemoteDataStyleState("viewer_1");
    await dataStyleState.mutateStyle(LOADED_MESH, {
      polygons: { coloring: { active: "constant", constant: GREEN } },
    });
    await dataStyleState.mutateStyle(OTHER_LOADED_MESH, {
      polygons: { coloring: { active: "constant", constant: BLUE } },
    });

    scene.restyleItems();

    expect([
      drawnCellColors(requireEntry(scene.hybridDb[LOADED_MESH])),
      drawnCellColors(requireEntry(scene.hybridDb[OTHER_LOADED_MESH])),
    ]).toStrictEqual([[GREEN_CELL], [BLUE_CELL]]);
  });

  test("a restyled model uploads the colors of all its parts once", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(modelSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(UPLOADED_MODEL);
    const modified = vi.fn<() => void>();
    requireEntry(scene.hybridDb[UPLOADED_MODEL]).polydata.onModified(modified);

    scene.restyleItem(UPLOADED_MODEL);

    expect(modified.mock.calls).toStrictEqual([[expect.anything()]]);
  });
});
