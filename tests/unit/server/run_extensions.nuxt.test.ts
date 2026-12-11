// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";

// Local imports
import { EXTENSIONS, launched, mockRunExtension } from "@ogw_tests/unit/helpers/extensions";
import {
  EXTENSION_RUN_TIMEOUT_MS,
  type ExtensionLaunch,
  runExtensionsIsolated,
} from "@geode/opengeodeweb-front/server/utils/run_extensions.ts";

vi.setConfig({ testTimeout: 10_000 });

describe("run extensions isolated", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("runs the other extensions when one fails", async () => {
    const runExtension = mockRunExtension()
      .mockResolvedValueOnce(launched("good"))
      .mockRejectedValueOnce(new Error("metadata.json is missing"));

    const result = await runExtensionsIsolated(EXTENSIONS, runExtension);

    expect(result).toStrictEqual({
      extensionsArray: [{ id: "good" }],
      failedExtensions: [{ id: "bad", message: "metadata.json is missing" }],
    });
  });

  test("reports an extension that does not start in time and stops it when it starts late", async () => {
    vi.useFakeTimers();
    const lateStop = vi.fn<() => void>();
    const { promise: lateLaunch, resolve: startLate } =
      Promise.withResolvers<ExtensionLaunch<{ id: string }>>();
    const runExtension = mockRunExtension()
      .mockResolvedValueOnce(launched("good"))
      .mockReturnValueOnce(lateLaunch);

    const running = runExtensionsIsolated(EXTENSIONS, runExtension);
    await vi.advanceTimersByTimeAsync(EXTENSION_RUN_TIMEOUT_MS);
    const result = await running;

    expect(result).toStrictEqual({
      extensionsArray: [{ id: "good" }],
      failedExtensions: [{ id: "bad", message: "Extension bad did not start within 60 s" }],
    });
    expect(lateStop).not.toHaveBeenCalled();

    startLate(launched("bad", lateStop));
    await vi.waitFor(() => {
      expect(lateStop).toHaveBeenCalledWith();
    });
  });

  test("does not stop the extensions that start in time", async () => {
    const stop = vi.fn<() => void>();
    const runExtension = mockRunExtension()
      .mockResolvedValueOnce(launched("good", stop))
      .mockResolvedValueOnce(launched("bad", stop));

    const result = await runExtensionsIsolated(EXTENSIONS, runExtension);

    expect(result).toStrictEqual({
      extensionsArray: [{ id: "good" }, { id: "bad" }],
      failedExtensions: [],
    });
    expect(stop).not.toHaveBeenCalled();
  });
});
