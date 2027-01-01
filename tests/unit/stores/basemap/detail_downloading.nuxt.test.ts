// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  createBasemapDetailMocks,
  resolveDetail,
  setupBasemapDetail,
} from "@ogw_tests/unit/helpers/basemap_detail_setup";
import { flush, moveCamera } from "@ogw_tests/unit/helpers/basemap_detail";

vi.setConfig({ testTimeout: 10_000 });

// The camera rests before a detail is built
const REST_DELAY = 250;

describe("download of the detail of the basemap", () => {
  const mocks = createBasemapDetailMocks();

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("it is told until the detail is shown", async () => {
    const { detail } = await setupBasemapDetail(mocks, { slowDetail: true });

    expect(detail.downloading).toBe(false);

    await vi.advanceTimersByTimeAsync(REST_DELAY);

    expect(detail.downloading).toBe(true);

    resolveDetail(mocks);
    await flush();

    expect(detail.downloading).toBe(false);
    expect(detail.detailId).toBe("detail-1");
  });

  test("it is no longer told once the camera moves: its result is not for this view", async () => {
    const { detail } = await setupBasemapDetail(mocks, { slowDetail: true });
    await vi.advanceTimersByTimeAsync(REST_DELAY);
    moveCamera();
    await flush();

    expect(detail.downloading).toBe(false);

    resolveDetail(mocks);
    await flush();

    expect(detail.downloading).toBe(false);
  });
});
