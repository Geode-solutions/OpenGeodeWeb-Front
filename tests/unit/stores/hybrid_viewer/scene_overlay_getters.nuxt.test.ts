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

const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 0.5 };
const OPACITY = 0.3;

const meshSources: EntrySources = {
  lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

describe("hybrid scene overlay getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    await useHybridViewerScene("viewer_1").addItem(MESH_ID);
  });

  test("points never shown are not visible and have no light color", () => {
    const scene = useHybridViewerScene("viewer_1");

    expect([
      scene.pointsVisibility(MESH_ID),
      scene.pointsColor(MESH_ID),
      scene.pointsOpacity(MESH_ID),
    ]).toStrictEqual([false, undefined, undefined]);
  });

  test("shown points have the visibility, color and opacity of their overlay", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);

    scene.setPointsColor(MESH_ID, BLUE);

    expect([
      scene.pointsVisibility(MESH_ID),
      scene.pointsColor(MESH_ID),
      scene.pointsOpacity(MESH_ID),
    ]).toStrictEqual([true, { red: 0, green: 0, blue: RGB_MAX }, BLUE.alpha]);
  });

  test("the points opacity is the one set on their overlay", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);

    scene.setPointsOpacity(MESH_ID, OPACITY);

    expect(scene.pointsOpacity(MESH_ID)).toBe(OPACITY);
  });

  test("data out of the light view has no points", () => {
    const scene = useHybridViewerScene("viewer_1");

    expect(scene.pointsVisibility("absent-mesh")).toBeUndefined();
  });
});
