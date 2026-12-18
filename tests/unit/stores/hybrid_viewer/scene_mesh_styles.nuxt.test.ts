import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { RGB_MAX, drawnCellColors, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { MESH_ID } from "@ogw_tests/unit/helpers/hybrid_detail";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const POINT_SIZE = 4;
const LINE_WIDTH = 3;
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const POINTED_MESH = "pointed-mesh";
const EDGED_MESH = "edged-mesh";

const meshSources: EntrySources = {
  lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

describe("hybrid scene mesh styles", () => {
  setupActivePinia();

  beforeEach(async () => {
    useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
  });

  test("a mesh is drawn with the color and opacity of its main element", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_ID, {
      polygons: { coloring: { constant: SEE_THROUGH_RED } },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(MESH_ID);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);

    expect(drawnCellColors(entry)).toStrictEqual([[RGB_MAX, 0, 0, RGB_MAX]]);
    expect(entry.actor.getProperty().getOpacity()).toBe(HALF);
  });

  test("a mesh takes the color, opacity, point size and line width set in the viewer", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MESH_ID);

    scene.setMeshColor(MESH_ID, SEE_THROUGH_RED);
    scene.setPointSize(MESH_ID, POINT_SIZE);
    scene.setLineWidth(MESH_ID, LINE_WIDTH);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);
    const property = entry.actor.getProperty();

    expect(drawnCellColors(entry)).toStrictEqual([[RGB_MAX, 0, 0, RGB_MAX]]);
    expect([property.getOpacity(), property.getPointSize(), property.getLineWidth()]).toStrictEqual(
      [HALF, POINT_SIZE, LINE_WIDTH],
    );
  });

  test("an opacity set in the viewer applies to the mesh actor", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MESH_ID);

    scene.setOpacity(MESH_ID, HALF);

    expect(requireEntry(scene.hybridDb[MESH_ID]).actor.getProperty().getOpacity()).toBe(HALF);
  });

  test("an edges color set in the viewer colors the mesh's light edges", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(MESH_ID);

    scene.setEdgesColor(MESH_ID, RED);

    expect(requireEntry(scene.hybridDb[MESH_ID]).actor.getProperty().getEdgeColor()).toStrictEqual([
      1, 0, 0,
    ]);
  });

  test("a mesh built with visible points shows them in their color", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(POINTED_MESH, {
      polygons: {},
      points: { visibility: true, coloring: { constant: RED } },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(POINTED_MESH);

    const overlay = requireEntry(scene.hybridDb[POINTED_MESH]).pointsOverlay?.actor;

    expect([overlay?.getVisibility(), overlay?.getProperty().getColor()]).toStrictEqual([
      true,
      [1, 0, 0],
    ]);
  });

  test("a mesh built with visible edges draws them", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(EDGED_MESH, {
      polygons: {},
      edges: { visibility: true },
    });
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(EDGED_MESH);

    expect(requireEntry(scene.hybridDb[EDGED_MESH]).actor.getProperty().getEdgeVisibility()).toBe(
      true,
    );
  });
});
