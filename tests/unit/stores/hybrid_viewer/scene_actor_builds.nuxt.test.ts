import { type EntrySources, entrySourcesOf } from "@ogw_internal/stores/hybrid_viewer/detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { drawnHeights, requireEntry } from "@ogw_tests/unit/helpers/hybrid_parts";
import { lightViewableAlongZ, useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { requireRenderWindow, useHybridViewerCore } from "@ogw_internal/stores/hybrid_viewer/core";
import { isReactive } from "vue";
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

const meshSources: EntrySources = {
  lightViewables: { [DATA_ID]: lightViewableAlongZ([0, FIRST_TOP]) },
  hidden: new Set(),
  isModel: false,
  types: {},
};

describe("hybrid scene actor builds", () => {
  setupActivePinia();

  let renderer = useFakeRenderWindow();

  beforeEach(() => {
    renderer = useFakeRenderWindow();
    useHybridViewerScene("viewer_1").clear();
    useHybridViewerScene("viewer_1").zScale.value = 1;
    vi.mocked(entrySourcesOf).mockReset();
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
    const scene = useHybridViewerScene("viewer_1");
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
      .mockResolvedValueOnce(meshSources)
      .mockResolvedValueOnce({ lightViewables: {}, hidden: new Set(), isModel: false, types: {} });
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(DATA_ID);

    await scene.addItem(DATA_ID);

    expect(scene.hybridDb[DATA_ID]).toBeUndefined();
    expect(renderer.getActors()).toHaveLength(0);
  });

  test("the scene keeps its entries raw: their actor is the one drawn", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");

    await scene.addItem(DATA_ID);

    expect(isReactive(scene.hybridDb[DATA_ID])).toBe(false);
    expect(renderer.getActors()[0]).toBe(requireEntry(scene.hybridDb[DATA_ID]).actor);
  });

  test("a removed data leaves the generation and request maps", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(DATA_ID);
    scene.cancelRefine(DATA_ID);
    const deleted = vi.spyOn(Map.prototype, "delete");

    scene.removeItem(DATA_ID);

    expect(deleted.mock.calls.filter(([key]) => key === DATA_ID)).toStrictEqual([
      [DATA_ID],
      [DATA_ID],
    ]);
  });

  test("the detail replacing the bounding box is drawn at once", async () => {
    vi.mocked(entrySourcesOf).mockResolvedValue(meshSources);
    const scene = useHybridViewerScene("viewer_1");
    await scene.addItem(DATA_ID);
    const { genericRenderWindow } = useHybridViewerCore("viewer_1");
    const render = vi.spyOn(requireRenderWindow(genericRenderWindow).getRenderWindow(), "render");

    vi.spyOn(useBackStore(), "request").mockResolvedValueOnce({ mesh_components: [] });
    await scene.refineItem(DATA_ID);

    expect(render).toHaveBeenCalledWith();
  });
});
