// Node imports
import path from "node:path";

// Third party imports
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import {
  confFolderFiles,
  registerInConf,
  removeTempConfFolder,
  useTempConfFolder,
  writeArchive,
} from "@ogw_tests/unit/helpers/extension_archives";
import {
  extensionPathFromConf,
  registerExtensionFile,
} from "@geode/opengeodeweb-front/server/utils/app_config.ts";
import { closeZip } from "@ogw_tests/unit/helpers/fake_stream_zip";

vi.setConfig({ testTimeout: 10_000 });

vi.mock(import("conf") as Promise<unknown>, async () => {
  const { MemoryConf } = await import("@ogw_tests/unit/helpers/extension_archives");
  return { default: MemoryConf };
});
vi.mock(import("node-stream-zip") as Promise<unknown>, async () => {
  const { FakeStreamZip } = await import("@ogw_tests/unit/helpers/fake_stream_zip");
  return { default: { async: FakeStreamZip } };
});

const PROJECT = "project";
const PLATFORM = process.platform;
const MODELING = { id: "vease-modeling", name: "vease-modeling" };

describe("register extension file", () => {
  let confFolder = "";

  beforeEach(async () => {
    confFolder = await useTempConfFolder();
    closeZip.mockClear();
  });

  afterEach(async () => {
    Object.defineProperty(process, "platform", { value: PLATFORM });
    await removeTempConfFolder();
  });

  test("names the archive after the extension name when it equals the id", async () => {
    const tempPath = await writeArchive("upload.vext.part", MODELING);

    const archivePath = await registerExtensionFile(PROJECT, tempPath);

    expect(archivePath).toBe(path.join(confFolder, "vease-modeling.vext"));
    expect(extensionPathFromConf(PROJECT, "vease-modeling")).toBe(archivePath);
    expect(closeZip).toHaveBeenCalledWith();
    await expect(confFolderFiles()).resolves.toStrictEqual(["vease-modeling.vext"]);
  });

  test("names the archive after the extension name and id when they differ", async () => {
    const tempPath = await writeArchive("upload.vext.part", { id: "abc123", name: "Modeling" });

    const archivePath = await registerExtensionFile(PROJECT, tempPath);

    expect(archivePath).toBe(path.join(confFolder, "Modeling-abc123.vext"));
  });

  test("names the archive after the id when the name is missing", async () => {
    const tempPath = await writeArchive("upload.vext.part", { id: "abc123" });

    const archivePath = await registerExtensionFile(PROJECT, tempPath);

    expect(archivePath).toBe(path.join(confFolder, "abc123.vext"));
  });

  test("removes unsafe characters from the archive name", async () => {
    const tempPath = await writeArchive("upload.vext.part", { id: "a/b", name: "My:Ext?" });

    const archivePath = await registerExtensionFile(PROJECT, tempPath);

    expect(archivePath).toBe(path.join(confFolder, "MyExt-ab.vext"));
  });

  test("deletes the archive previously registered for the extension", async () => {
    registerInConf("vease-modeling", await writeArchive("old-download.vext", MODELING));
    const tempPath = await writeArchive("upload.vext.part", MODELING);

    await registerExtensionFile(PROJECT, tempPath);

    await expect(confFolderFiles()).resolves.toStrictEqual(["vease-modeling.vext"]);
  });

  // Simulates Windows on a case-sensitive file system, where both files can exist
  test.skipIf(process.platform !== "linux")(
    "keeps the archive when the previous one differs only in case on Windows",
    async () => {
      Object.defineProperty(process, "platform", { value: "win32" });
      registerInConf("vease-modeling", await writeArchive("VEASE-MODELING.vext", MODELING));
      const tempPath = await writeArchive("upload.vext.part", MODELING);

      await registerExtensionFile(PROJECT, tempPath);

      await expect(confFolderFiles()).resolves.toStrictEqual([
        "VEASE-MODELING.vext",
        "vease-modeling.vext",
      ]);
    },
  );

  test("keeps a single copy when two copies of the extension piled up", async () => {
    await writeArchive("config.json", {});
    await writeArchive("other-upload.vext.part", MODELING);
    await writeArchive("vease-modeling.vext", MODELING);
    await writeArchive("stale.vext", { id: "stale" });
    registerInConf("vease-modeling", await writeArchive("vease-modeling (1).vext", MODELING));
    registerInConf("other", await writeArchive("other.vext", { id: "other" }));
    const tempPath = await writeArchive("upload.vext.part", MODELING);

    await registerExtensionFile(PROJECT, tempPath);

    await expect(confFolderFiles()).resolves.toStrictEqual([
      "config.json",
      "other-upload.vext.part",
      "other.vext",
      "vease-modeling.vext",
    ]);
  });

  test("deletes the temporary file when its metadata is invalid", async () => {
    const tempPath = await writeArchive("upload.vext.part", { name: "no id" });

    await expect(registerExtensionFile(PROJECT, tempPath)).rejects.toThrow(TypeError);

    await expect(confFolderFiles()).resolves.toStrictEqual([]);
  });

  test("deletes the temporary file when the id is not a valid file name", async () => {
    const tempPath = await writeArchive("upload.vext.part", { id: ".." });

    await expect(registerExtensionFile(PROJECT, tempPath)).rejects.toThrow(TypeError);

    await expect(confFolderFiles()).resolves.toStrictEqual([]);
  });
});
