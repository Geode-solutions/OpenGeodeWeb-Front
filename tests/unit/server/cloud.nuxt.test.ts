// Node imports
import type { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Third party imports
import { afterEach, describe, expect, test, vi } from "vitest";

// Local imports
import { addSupervisorProgram } from "@geode/opengeodeweb-front/server/utils/cloud.ts";

vi.setConfig({ testTimeout: 10_000 });

// Read and write for the owner only
const OWNER_ONLY_MODE = 0o600;

vi.mock(import("node:child_process") as Promise<unknown>, async () => ({
  ...(await vi.importActual("node:child_process")),
  execFileSync: vi.fn<typeof execFileSync>(),
}));

describe("supervisor program", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("gives the environment to the program", () => {
    const writeFileSync = vi.spyOn(fs, "writeFileSync").mockReturnValue();

    addSupervisorProgram("extension", "/bin/extension-back", ["--port", "5000"], {
      OGW_MICROSERVICES_TOKEN: "t",
    });

    expect(writeFileSync).toHaveBeenCalledWith(
      path.join("/etc/supervisor/conf.d", "extension.conf"),
      expect.stringContaining('\nenvironment=OGW_MICROSERVICES_TOKEN="t"\n'),
      expect.anything(),
    );
  });

  test("keeps the conf, which holds the instance token, to its owner", () => {
    const writeFileSync = vi.spyOn(fs, "writeFileSync").mockReturnValue();

    addSupervisorProgram("extension", "/bin/extension-back", [], { OGW_MICROSERVICES_TOKEN: "t" });

    expect(writeFileSync).toHaveBeenCalledWith(
      path.join("/etc/supervisor/conf.d", "extension.conf"),
      expect.any(String),
      { mode: OWNER_ONLY_MODE },
    );
  });
});
