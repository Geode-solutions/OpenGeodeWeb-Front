// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { assertDefined, setupActivePinia } from "@ogw_tests/utils";
import { loadGlobeImagery, loadGlobeTile, retryMissingTile } from "@ogw_front/utils/globe_tiles";
import { useBackStore } from "@ogw_front/stores/back";
import { useFeedbackStore } from "@ogw_front/stores/feedback";
import { useInfraStore } from "@ogw_front/stores/infra";

vi.setConfig({ testTimeout: 5000 });

const NOT_FOUND = 404;
const TILE = { url: "globe://5/16/11" };
const IMAGE = new Uint8Array([1, 2, 3]);

const fetchMock = vi.fn<typeof fetch>();

async function missing(): Promise<Response> {
  await Promise.resolve();
  return new Response("", { status: NOT_FOUND });
}

// The feedback and the busy counter, which a tile must leave alone
function expectQuiet(): void {
  expect(useFeedbackStore().feedbacks).toStrictEqual([]);
  expect(useBackStore().start_request).not.toHaveBeenCalled();
  expect(useBackStore().request_counter).toBe(0);
}

describe("globe tiles", () => {
  beforeEach(() => {
    setupActivePinia();
    useInfraStore().microservices_token = "instance-token";
    fetchMock.mockReset().mockImplementation(async () => {
      await Promise.resolve();
      return new Response(IMAGE);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  test("asks the back for a tile, with its instance token", async () => {
    const { data } = await loadGlobeTile(TILE, new AbortController());

    expect(data).toStrictEqual(IMAGE.buffer);

    const [url, options] = assertDefined(fetchMock.mock.lastCall);

    expect(url).toBe(`${useBackStore().base_url}/opengeodeweb_back/basemap/tile`);
    expect(options).toMatchObject({ method: "POST", body: JSON.stringify({ z: 5, x: 16, y: 11 }) });
    expect(new Headers(options?.headers).get("Authorization")).toBe("Bearer instance-token");

    expectQuiet();
  });

  test("rejects a missing tile without feedback, and asks it again the next time", async () => {
    fetchMock.mockImplementationOnce(missing);

    await expect(loadGlobeTile(TILE, new AbortController())).rejects.toMatchObject({
      status: NOT_FOUND,
    });

    expectQuiet();

    await expect(loadGlobeTile(TILE, new AbortController())).resolves.toBeDefined();
  });

  test("reads a back out of reach as a missing tile", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    // MapLibre then shows the parent tile, and reports no error
    await expect(loadGlobeTile(TILE, new AbortController())).rejects.toMatchObject({
      status: NOT_FOUND,
    });

    expectQuiet();
  });

  test("tells when a missing tile comes back", async () => {
    fetchMock.mockImplementationOnce(missing).mockImplementationOnce(missing);

    await expect(loadGlobeTile(TILE, new AbortController())).rejects.toThrow(TILE.url);

    // Still missing, back, then nothing left to ask
    await expect(retryMissingTile()).resolves.toBe(false);
    await expect(retryMissingTile()).resolves.toBe(true);
    await expect(retryMissingTile()).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  test("passes an abort on", async () => {
    fetchMock.mockImplementationOnce(async (_url, options) => {
      const aborted = Promise.withResolvers<Response>();
      options?.signal?.addEventListener("abort", () => {
        aborted.reject(options.signal?.reason);
      });
      const response = await aborted.promise;
      return response;
    });
    const abortController = new AbortController();
    const tile = loadGlobeTile(TILE, abortController);
    abortController.abort();

    await expect(tile).rejects.toMatchObject({ name: "AbortError" });

    expectQuiet();
  });
});

describe("globe imagery", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("reads the credit and the deepest zoom of the back", async () => {
    vi.spyOn(useBackStore(), "request").mockResolvedValue({ attribution: "EOX", max_zoom: 14 });

    await expect(loadGlobeImagery()).resolves.toStrictEqual({ attribution: "EOX", maxZoom: 14 });
  });

  test("is left out when the back does not answer", async () => {
    vi.spyOn(useBackStore(), "request").mockRejectedValue(new Error("back disconnected"));

    await expect(loadGlobeImagery()).resolves.toBeUndefined();
  });
});
