// Node imports
import { unlink } from "node:fs/promises";

// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { deleteConfKey, fsError } from "@ogw_tests/unit/helpers/extensions";
import { removeExtensionFromConf } from "@geode/opengeodeweb-front/server/utils/app_config.ts";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("node:fs/promises") as Promise<unknown>, async () => ({
  ...(await vi.importActual("node:fs/promises")),
  unlink: vi.fn<typeof unlink>(),
}));
vi.mock(import("conf") as Promise<unknown>, async () => {
  const { FakeConf } = await import("@ogw_tests/unit/helpers/extensions");
  return { default: FakeConf };
});

describe("remove extension from conf", () => {
  beforeEach(() => {
    deleteConfKey.mockReset();
  });

  test("removes the extension when its archive is already gone", async () => {
    vi.mocked(unlink).mockRejectedValueOnce(fsError("ENOENT"));

    await removeExtensionFromConf("project", "broken");

    expect(deleteConfKey).toHaveBeenCalledWith("extensions.broken");
  });

  test("throws other archive deletion errors", async () => {
    vi.mocked(unlink).mockRejectedValueOnce(fsError("EPERM"));

    await expect(removeExtensionFromConf("project", "broken")).rejects.toThrow("EPERM");
    expect(deleteConfKey).not.toHaveBeenCalled();
  });
});
