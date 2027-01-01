// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { mockAs } from "@ogw_tests/utils";
import { setupTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";
import { useOnlineGroupStore } from "@ogw_front/stores/online_group";

vi.setConfig({ testTimeout: 10_000 });

const NOT_FOUND = 404;

// A place without any geological map: the back leaves it out, or finds nothing when it is asked alone
async function buildWithoutGeology({ maps }: Record<string, unknown>): Promise<unknown> {
  await Promise.resolve();
  const built = mockAs<string[]>(maps).filter((map) => map !== "geology");
  if (built.length === 0) {
    throw Object.assign(new Error("No map"), {
      data: { code: NOT_FOUND, name: "Not Found", description: "No map here" },
    });
  }
  return {
    id: "basemap-1",
    columns: 1,
    rows: 1,
    maps: built.map((map) => ({ map })),
    failed_maps: [],
  };
}

async function toggleTwice(): Promise<void> {
  const onlineGroupStore = useOnlineGroupStore();
  onlineGroupStore.toggle();
  await flushPromises();
  onlineGroupStore.toggle();
  await flushPromises();
}

describe("online data hidden then shown, with a map that has nothing here", () => {
  let mocks = createTopographyMocks();

  beforeEach(async () => {
    mocks = createTopographyMocks();
    mocks.buildRequest.mockImplementation(buildWithoutGeology);
    await setupTopography(mocks);
  });

  test("the map stays chosen beside the others, without any download", async () => {
    const basemapStore = useBasemapStore();
    await basemapStore.setMaps(["satellite", "geology"]);
    mocks.buildRequest.mockClear();
    await toggleTwice();

    expect(basemapStore.maps).toStrictEqual(["satellite", "geology"]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });

  test("the map stays chosen alone, without any download", async () => {
    const basemapStore = useBasemapStore();
    await basemapStore.setMaps(["geology"]);
    mocks.buildRequest.mockClear();
    await toggleTwice();

    expect(basemapStore.maps).toStrictEqual(["geology"]);
    expect(mocks.buildRequest).not.toHaveBeenCalled();
  });
});
