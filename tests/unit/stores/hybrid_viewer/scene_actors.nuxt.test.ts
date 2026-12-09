import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { drawnHeights, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { mergePolydata } from "@ogw_internal/stores/hybrid_viewer/merge";
import { setEntryExplodedBounds } from "@ogw_internal/stores/hybrid_viewer/parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useBackStore } from "@ogw_front/stores/back";
import { useHybridViewerScene } from "@ogw_internal/stores/hybrid_viewer/scene";

vi.mock(import("@ogw_internal/stores/hybrid_viewer/detail"), async (importOriginal) => ({
  ...(await importOriginal()),
  entrySourcesOf: vi.fn<typeof entrySourcesOf>(),
}));

vi.mock(import("@ogw_internal/stores/hybrid_viewer/merge"), async (importOriginal) => {
  const original = await importOriginal();
  return { mergePolydata: vi.fn<typeof original.mergePolydata>(original.mergePolydata) };
});

vi.setConfig({ testTimeout: 10_000 });

const DATA_ID = "data-1";
const SHOWN_PART = "shown-part";
const HIDDEN_PART = "hidden-part";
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
    sources.resolve({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) },
      hidden: new Set(),
      isModel: false,
      types: {},
    });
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
        isModel: false,
        types: {},
      });
    const scene = useHybridViewerScene();

    const first = scene.addItem(DATA_ID);
    await scene.addItem(DATA_ID);
    firstSources.resolve({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
      hidden: new Set(),
      isModel: false,
      types: {},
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
    sources.resolve({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) },
      hidden: new Set(),
      isModel: false,
      types: {},
    });
    await adding;

    expect(scene.hybridDb[DATA_ID]?.actor.getScale()[2]).toBe(Z_SCALE);
  });

  test("the detail replacing the bounding box keeps the explode", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
      hidden: new Set(),
      isModel: false,
      types: {},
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
      isModel: false,
      types: {},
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

  test("a refine stays pending until its actor is rebuilt", async () => {
    const answer = Promise.withResolvers<unknown>();
    const rebuiltSources = Promise.withResolvers<EntrySources>();
    vi.spyOn(useBackStore(), "request").mockReturnValueOnce(answer.promise);
    vi.mocked(entrySourcesOf)
      .mockResolvedValueOnce({
        lightViewables: { [DATA_ID]: lightViewableAlongZ([0]) },
        hidden: new Set(),
        isModel: false,
        types: {},
      })
      .mockReturnValueOnce(rebuiltSources.promise);
    const scene = useHybridViewerScene();
    await scene.addItem(DATA_ID);

    const refining = scene.refineItem(DATA_ID);

    expect(scene.pendingRefines.value).toBe(1);

    answer.resolve({ binary_light_viewable: lightViewableAlongZ([0, FIRST_TOP]) });
    await vi.waitFor(() => {
      expect(vi.mocked(entrySourcesOf)).toHaveBeenCalledTimes(2);
    });

    expect(scene.pendingRefines.value).toBe(1);

    rebuiltSources.resolve({
      lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
      hidden: new Set(),
      isModel: false,
      types: {},
    });
    await refining;

    expect(scene.pendingRefines.value).toBe(0);
  });

  test("an actor rebuilt with hidden parts and an explode merges its parts once", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue({
      lightViewables: {
        [SHOWN_PART]: lightViewableAlongZ([0, FIRST_TOP]),
        [HIDDEN_PART]: lightViewableAlongZ([SECOND_TOP]),
      },
      hidden: new Set([HIDDEN_PART]),
      isModel: false,
      types: {},
    });
    const scene = useHybridViewerScene();
    await scene.addItem(DATA_ID);
    setEntryExplodedBounds(requireEntry(scene.hybridDb[DATA_ID]), [0, 0, 0, 0, 0, EXPLODED_TOP]);
    vi.mocked(mergePolydata).mockClear();

    vi.spyOn(useBackStore(), "request").mockResolvedValueOnce({ mesh_components: [] });
    await scene.refineItem(DATA_ID);

    expect(vi.mocked(mergePolydata).mock.calls).toStrictEqual([[expect.any(Array)]]);
    // The hidden part still spans the compact z range the explode stretches
    expect(drawnHeights(scene.hybridDb[DATA_ID])).toStrictEqual([
      0,
      (FIRST_TOP * EXPLODED_TOP) / SECOND_TOP,
    ]);
  });

  test("a rebuild with nothing to draw removes the previous actor", async () => {
    vi.mocked(entrySourcesOf)
      .mockResolvedValueOnce({
        lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
        hidden: new Set(),
        isModel: false,
        types: {},
      })
      .mockResolvedValueOnce({ lightViewables: {}, hidden: new Set(), isModel: false, types: {} });
    const scene = useHybridViewerScene();
    await scene.addItem(DATA_ID);

    await scene.addItem(DATA_ID);

    expect(scene.hybridDb[DATA_ID]).toBeUndefined();
    expect(renderer.getActors()).toHaveLength(0);
  });
});
