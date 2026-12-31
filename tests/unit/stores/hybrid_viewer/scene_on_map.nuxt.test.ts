import { describe, expect, test, vi } from "vitest";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { chosenArea } from "@ogw_tests/unit/helpers/chosen_area";
import { entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { setupActivePinia } from "@ogw_tests/utils";
import { useCrsStore } from "@ogw_front/stores/crs";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const DATA_ID = "data-1";
const SIDE = 2;

describe("first data of a scene with a chosen area", () => {
  // The data is at the origin
  test.each([
    { place: "on", first: -1, moved: false },
    { place: "out of", first: 1, moved: true },
  ])("the first data moves the camera $place the map: $moved", async ({ first, moved }) => {
    setupActivePinia();
    const renderer = useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    setDataItems([]);
    const bounds = { x_min: first, y_min: first, x_max: first + SIDE, y_max: first + SIDE };
    useCrsStore().setChosenArea({ ...chosenArea(), bounds });
    vi.mocked(entrySourcesOf).mockResolvedValueOnce({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, 1]) },
      hidden: new Set(),
      isModel: false,
      types: {},
    });
    const camera = renderer.getActiveCamera();
    const position = camera.getPosition();
    await useHybridViewerScene("viewer_1").addItem(DATA_ID);

    expect(camera.getPosition().join(",") !== position.join(",")).toBe(moved);
    expect(renderer.getActors()).toHaveLength(1);
  });
});
