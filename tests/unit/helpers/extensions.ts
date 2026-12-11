// Third party imports
import { type Mock, vi } from "vitest";

// Local imports
import type { ExtensionLaunch } from "@geode/opengeodeweb-front/server/utils/run_extensions.ts";

type Stop = ExtensionLaunch<unknown>["stop"];
type RunExtension = (
  extensionId: string,
  extensionPath: string,
) => Promise<ExtensionLaunch<{ id: string }>>;

const EXTENSIONS = {
  good: { path: "/extensions/good.vext" },
  bad: { path: "/extensions/bad.vext" },
};
const GOOD_METADATA = {
  id: "good",
  name: "good",
  version: "1.0.0",
  backendExecutable: "good-back",
  frontendFile: "good.es.js",
};
const MISSING_ARCHIVE_PATH = "/config/project/missing.vext";

// An extension launch whose descriptor is its id, with a spied stop
function launched(id: string, stop = vi.fn<Stop>()): ExtensionLaunch<{ id: string }> {
  return { descriptor: { id }, stop };
}

function mockRunExtension(): Mock<RunExtension> {
  return vi.fn<RunExtension>();
}

// A file system error, as node:fs throws it
function fsError(code: string): NodeJS.ErrnoException {
  return Object.assign(new Error(code), { code });
}

const deleteConfKey = vi.fn<(key: string) => void>();

// The Conf store of a project with one extension, whose archive is at MISSING_ARCHIVE_PATH
class FakeConf {
  public readonly path = "/config/project/config.json";
  public readonly get = vi.fn<() => string>(() => MISSING_ARCHIVE_PATH);
  public readonly delete = deleteConfKey;
}

export { EXTENSIONS, FakeConf, deleteConfKey, GOOD_METADATA, fsError, launched, mockRunExtension };
