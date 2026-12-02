import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { drawnHeights, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { POINTS_DEFAULT_SIZE } from "@ogw_front/utils/default_styles/constants";
import { setEntryExplodedBounds } from "@ogw_internal/stores/hybrid_viewer/parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.setConfig({ testTimeout: 10_000 });

const DATA_ID = "data-1";
const FIRST_TOP = 1;
const SECOND_TOP = 3;
const EXPLODED_TOP = 6;
const Z_SCALE = 4;

describe("hybrid scene actors", () => {
  setupActivePinia();

  let renderer = useFakeRenderWindow();

  beforeEach(() => {
    renderer = useFakeRenderWindow();
    useHybridViewerScene().clear();
    useHybridViewerScene().zScale.value = 1;
    vi.mocked(entrySourcesOf).mockReset();
  });

  test("a data removed while its geometry loads is not added", async () => {
    const sources = Promise.withResolvers<EntrySources>();
    vi.mocked(entrySourcesOf).mockReturnValueOnce(sources.promise);
    const scene = useHybridViewerScene();

    const adding = scene.addItem(DATA_ID);
    scene.removeItem(DATA_ID);
    sources.resolve({ lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) }, hidden: new Set() });
    await adding;

    expect(scene.hybridDb[DATA_ID]).toBeUndefined();
    expect(renderer.getActors()).toHaveLength(0);
  });

  test("of two rebuilds of a data, the last started wins", async () => {
    const firstSources = Promise.withResolvers<EntrySources>();
    vi.mocked(entrySourcesOf)
      .mockReturnValueOnce(firstSources.promise)
      .mockResolvedValueOnce({
        lightViewables: { [DATA_ID]: lightViewableAlongZ([0, SECOND_TOP]) },
        hidden: new Set(),
      });
    const scene = useHybridViewerScene();

    const first = scene.addItem(DATA_ID);
    await scene.addItem(DATA_ID);
    firstSources.resolve({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
      hidden: new Set(),
    });
    await first;

    expect(drawnHeights(scene.hybridDb[DATA_ID])).toStrictEqual([0, SECOND_TOP]);
    expect(renderer.getActors()).toHaveLength(1);
  });

  test("the z-scaling set while the geometry loads applies to the new actor", async () => {
    const sources = Promise.withResolvers<EntrySources>();
    vi.mocked(entrySourcesOf).mockReturnValueOnce(sources.promise);
    const scene = useHybridViewerScene();

    const adding = scene.addItem(DATA_ID);
    scene.zScale.value = Z_SCALE;
    sources.resolve({ lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) }, hidden: new Set() });
    await adding;

    expect(scene.hybridDb[DATA_ID]?.actor.getScale()[2]).toBe(Z_SCALE);
  });

  test("the detail replacing the bounding box keeps the explode", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
      hidden: new Set(),
    });
    const scene = useHybridViewerScene();
    await scene.addItem(DATA_ID);
    setEntryExplodedBounds(requireEntry(scene.hybridDb[DATA_ID]), [0, 0, 0, 0, 0, EXPLODED_TOP]);

    vi.spyOn(useBackStore(), "request").mockResolvedValueOnce({ mesh_components: [] });
    await scene.refineItem(DATA_ID);

    expect(drawnHeights(scene.hybridDb[DATA_ID])).toStrictEqual([0, EXPLODED_TOP]);
  });

  test("a data removed then added again ignores the detail asked before", async () => {
    const answer = Promise.withResolvers<unknown>();
    vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) },
      hidden: new Set(),
    });
    const scene = useHybridViewerScene();
    await scene.addItem(DATA_ID);

    const refining = scene.refineItem(DATA_ID);
    scene.removeItem(DATA_ID);
    await scene.addItem(DATA_ID);
    answer.resolve({ binary_light_viewable: lightViewableAlongZ([0, FIRST_TOP]) });
    await refining;

    expect(vi.mocked(entrySourcesOf).mock.calls).toStrictEqual([[DATA_ID], [DATA_ID]]);
  });

  test("corners are drawn as points of the default size", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) },
      hidden: new Set(),
    });
    const scene = useHybridViewerScene();

    await scene.addItem(DATA_ID);

    expect(scene.hybridDb[DATA_ID]?.actor.getProperty().getPointSize()).toBe(POINTS_DEFAULT_SIZE);
  });
});
