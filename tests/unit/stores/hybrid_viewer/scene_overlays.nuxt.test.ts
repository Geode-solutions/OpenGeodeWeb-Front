import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { RGB_MAX, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { MESH_ID } from "@ogw_tests/unit/helpers/hybrid_detail";
import { Representation } from "@kitware/vtk.js/Rendering/Core/Property/Constants";
import { setEntryExplodedBounds } from "@ogw_internal/stores/hybrid_viewer/parts";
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
const POINT_SIZE = 4;
const EXPLODED_TOP = 6;
// Its own id: the styles cache empties only once the database is observed cleared
const STYLED_MESH = "styled-mesh";
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };

const meshSources: EntrySources = {
  lightViewables: { [MESH_ID]: lightViewableAlongZ([0, 1]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

describe("light points and edges overlays", () => {
  setupActivePinia();

  let renderer = useFakeRenderWindow();

  beforeEach(async () => {
    renderer = useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    await useDataStyleStore("viewer_1").clear();
    vi.mocked(entrySourcesOf).mockReset();
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    await useHybridViewerScene("viewer_1").addItem(MESH_ID);
  });

  test("showing the points adds an actor drawing the mesh as points", () => {
    const scene = useHybridViewerScene("viewer_1");

    scene.setPointsVisibility(MESH_ID, true);

    const entry = requireEntry(scene.hybridDb[MESH_ID]);
    const overlay = entry.pointsOverlay?.actor;

    expect(renderer.getActors()).toHaveLength(2);
    expect(overlay?.getMapper()?.getInputData()).toBe(entry.polydata);
    expect(overlay?.getProperty().getRepresentation()).toBe(Representation.POINTS);
    expect(overlay?.getVisibility()).toBe(true);
  });

  test("hiding the data hides its points", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);

    scene.setVisibility(MESH_ID, false);

    expect(requireEntry(scene.hybridDb[MESH_ID]).pointsOverlay?.actor.getVisibility()).toBe(false);
  });

  test("the points take their color, opacity and size", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);

    scene.setPointsColor(MESH_ID, SEE_THROUGH_RED);
    scene.setPointSize(MESH_ID, POINT_SIZE);

    const property = requireEntry(scene.hybridDb[MESH_ID]).pointsOverlay?.actor.getProperty();

    expect([property?.getColor(), property?.getOpacity(), property?.getPointSize()]).toStrictEqual([
      [1, 0, 0],
      HALF,
      POINT_SIZE,
    ]);
  });

  test("the points follow the merged geometry", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);
    const entry = requireEntry(scene.hybridDb[MESH_ID]);

    setEntryExplodedBounds(entry, [0, 0, 0, 0, 0, EXPLODED_TOP]);

    expect(entry.pointsOverlay?.actor.getMapper()?.getInputData()).toBe(entry.polydata);
  });

  test("removing the data removes its points", () => {
    const scene = useHybridViewerScene("viewer_1");
    scene.setPointsVisibility(MESH_ID, true);

    scene.removeItem(MESH_ID);

    expect(renderer.getActors()).toHaveLength(0);
  });

  test("showing the edges draws them on the light actor", () => {
    const scene = useHybridViewerScene("viewer_1");

    scene.setEdgesVisibility(MESH_ID, true);

    expect(requireEntry(scene.hybridDb[MESH_ID]).actor.getProperty().getEdgeVisibility()).toBe(
      true,
    );
  });

  test("points shown for the first time take their stored color and size", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(STYLED_MESH, {
      polygons: {},
      points: { visibility: false, size: POINT_SIZE, coloring: { constant: SEE_THROUGH_RED } },
    });
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(STYLED_MESH);

    scene.setPointsVisibility(STYLED_MESH, true);

    const property = requireEntry(scene.hybridDb[STYLED_MESH]).pointsOverlay?.actor.getProperty();

    expect([property?.getColor(), property?.getOpacity(), property?.getPointSize()]).toStrictEqual([
      [1, 0, 0],
      HALF,
      POINT_SIZE,
    ]);
  });
});
