import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { MESH_ID } from "@ogw_tests/unit/helpers/hybrid_detail";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };
const ABSENT_MESH = "absent-mesh";

const meshSources: EntrySources = {
  lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

describe("hybrid scene style getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene().clear();
    await useDataStyleStore().clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    await useHybridViewerScene().addItem(MESH_ID);
  });

  test("a mesh's color is the color its light actor draws", () => {
    const scene = useHybridViewerScene();

    scene.setMeshColor(MESH_ID, GREEN);

    expect(scene.meshColor(MESH_ID)).toStrictEqual({ red: 0, green: RGB_MAX, blue: 0 });
  });

  test("a mesh's edges color is the color its light actor draws its edges in", () => {
    const scene = useHybridViewerScene();

    scene.setEdgesColor(MESH_ID, BLUE);

    expect(scene.edgesColor(MESH_ID)).toStrictEqual({ red: 0, green: 0, blue: RGB_MAX });
  });

  test("data out of the light view has no light colors", () => {
    const scene = useHybridViewerScene();

    expect([scene.meshColor(ABSENT_MESH), scene.edgesColor(ABSENT_MESH)]).toStrictEqual([
      undefined,
      undefined,
    ]);
  });
});
