// Third party imports
import { describe, expect, test, vi } from "vitest";
import { flushPromises } from "@vue/test-utils";

// Local imports
import { DATA_ID, createTopographyMocks } from "@ogw_tests/unit/helpers/topography_mocks";
import { setupTopography, showTopography } from "@ogw_tests/unit/helpers/topography_store";
import { useBasemapStore } from "@ogw_front/stores/basemap";

vi.setConfig({ testTimeout: 10_000 });

describe("maps over the topography", () => {
  test("a shown map is draped on the topography too, until it goes", async () => {
    const mocks = createTopographyMocks();
    await setupTopography(mocks);
    await useBasemapStore().rebuild();

    expect(mocks.viewerRequest).toHaveBeenLastCalledWith("basemap_drape", {
      id: "basemap-1",
      data_ids: [DATA_ID],
    });

    const topographyStore = await showTopography();
    await flushPromises();

    expect(mocks.viewerRequest).toHaveBeenCalledWith("basemap_drape", {
      id: "basemap-1",
      data_ids: [DATA_ID, "surface-1"],
    });

    mocks.viewerRequest.mockClear();
    topographyStore.reset();
    await flushPromises();

    expect(mocks.viewerRequest).toHaveBeenCalledWith("basemap_drape", {
      id: "basemap-1",
      data_ids: [DATA_ID],
    });
  });
});
