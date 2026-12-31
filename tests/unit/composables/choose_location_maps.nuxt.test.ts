// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";

// Local imports
import { AREA, BOUNDS, LAMBERT_BOUNDS } from "@ogw_tests/unit/helpers/chosen_area";
import { LAMBERT, UTM } from "@ogw_tests/unit/helpers/crs";
import {
  buildResponse,
  createBasemapMocks,
  setupBasemapStore,
} from "@ogw_tests/unit/helpers/basemap_store";
import { mockAs } from "@ogw_tests/utils";
import { setDataItems } from "@ogw_tests/unit/helpers/data_items";
import { useChooseLocation } from "@ogw_front/composables/choose_location";
import { useCrs } from "@ogw_front/composables/crs";

vi.setConfig({ testTimeout: 10_000 });

const REBUILD_DELAY = 500;
const ONCE = 1;
const TWICE = 2;
const OTHER_AREA = { west: 2, south: 47, east: 3, north: 48 };
const OTHER_BOUNDS = { ...BOUNDS, y_min: 5_205_000, y_max: 5_316_000 };
const { area } = back_schemas.opengeodeweb_back.crs;
const { build } = back_schemas.opengeodeweb_back.basemap;

interface Request {
  schema: unknown;
  params: { area?: unknown; crs?: unknown; bounds?: unknown };
}

describe("maps of a chosen location", () => {
  let mocks = createBasemapMocks();
  let failing = false;

  // The back places the areas, and builds the maps unless it is failing
  async function answer(request: unknown): Promise<unknown> {
    await Promise.resolve();
    const { schema, params } = mockAs<Request>(request);
    if (schema === area) {
      if (params.crs !== undefined) {
        return { crs: LAMBERT, bounds: LAMBERT_BOUNDS };
      }
      return { crs: UTM, bounds: params.area === AREA ? BOUNDS : OTHER_BOUNDS };
    }
    if (schema === build && failing) {
      throw new Error("Basemap unavailable: no tile could be downloaded");
    }
    return buildResponse("basemap-1");
  }

  function builtBounds(): unknown[] {
    return mocks.backRequest.mock.calls
      .map(([request]) => mockAs<Request>(request))
      .filter(({ schema }) => schema === build)
      .map(({ params }) => params.bounds);
  }

  async function choose(place: typeof AREA): Promise<void> {
    await useChooseLocation().chooseLocation(place);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);
  }

  async function setup(): Promise<ReturnType<typeof setupBasemapStore>> {
    const store = setupBasemapStore(mocks);
    setDataItems([]);
    await nextTick();
    return store;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    failing = false;
    mocks = createBasemapMocks();
    mocks.backRequest.mockImplementation(answer);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test.each([
    { place: "another place", next: OTHER_AREA, bounds: OTHER_BOUNDS },
    { place: "the same place", next: AREA, bounds: BOUNDS },
  ])("after a failed build, $place has its maps built", async ({ next, bounds }) => {
    const store = await setup();
    failing = true;
    await choose(AREA);

    expect(store.maps).toStrictEqual([]);

    failing = false;
    await choose(next);

    expect(store.maps).toStrictEqual(["satellite"]);
    expect(store.basemapId).toBe("basemap-1");
    expect(builtBounds()).toStrictEqual([BOUNDS, bounds]);
  });

  test("the last maps, hidden by the user, are shown at the new place", async () => {
    const store = await setup();
    await choose(AREA);
    await store.setMaps([]);
    await choose(OTHER_AREA);

    expect(store.maps).toStrictEqual(["satellite"]);
    expect(builtBounds()).toStrictEqual([BOUNDS, OTHER_BOUNDS]);
  });

  test("the same place chosen twice keeps its map", async () => {
    await setup();
    await choose(AREA);
    await choose(AREA);

    expect(builtBounds()).toHaveLength(ONCE);
  });

  test("another project crs does not show the hidden maps", async () => {
    const store = await setup();
    await choose(AREA);
    await store.setMaps([]);
    await useCrs().changeProjectCrs(LAMBERT);
    await vi.advanceTimersByTimeAsync(REBUILD_DELAY);

    expect(store.maps).toStrictEqual([]);
    expect(builtBounds()).toHaveLength(ONCE);
  });

  test("an opened project keeps its maps hidden", async () => {
    const store = await setup();
    await choose(AREA);
    await store.importStores({ maps: [] });
    await vi.advanceTimersByTimeAsync(TWICE * REBUILD_DELAY);

    expect(store.maps).toStrictEqual([]);
    expect(builtBounds()).toHaveLength(ONCE);
  });
});
