// Node imports
import { once } from "node:events";

// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import {
  IDLE_SCRIPT,
  READY_MESSAGE,
  isAlive,
  pidOf,
  spawnIdleNode,
  spawnNodeWithGrandchild,
} from "@ogw_tests/unit/helpers/process";
import { LICENSE, LICENSE_SIGNATURE, recordLogs } from "@ogw_tests/unit/helpers/fake_cloud_api";
import {
  killAllChildren,
  registerChild,
} from "@geode/opengeodeweb-front/server/utils/child_registry.ts";
import { killProcessTree } from "@geode/opengeodeweb-front/server/utils/process_tree.ts";
import { runScript } from "@geode/opengeodeweb-front/server/utils/microservices_process.ts";

vi.setConfig({ testTimeout: 10_000 });

describe("child registry", () => {
  test("kills the registered children", async () => {
    const child = await spawnIdleNode();
    const exited = once(child, "exit");
    registerChild(child);
    killAllChildren();
    await exited;

    expect(isAlive(pidOf(child))).toBe(false);
  });

  test("kills the microservices started by runScript", async () => {
    const child = await runScript("", "node", ["-e", IDLE_SCRIPT], READY_MESSAGE);
    const exited = once(child, "exit");
    killAllChildren();
    await exited;

    expect(isAlive(pidOf(child))).toBe(false);
  });
});

describe("runScript()", () => {
  test("gives the variables to the child, and neither to its arguments nor to the logs", async () => {
    const logs = recordLogs();
    const script = `console.log("license of " + process.env.GEODE_LICENSE_DATA?.length); ${IDLE_SCRIPT}`;

    const child = await runScript(
      "",
      "node",
      ["-e", script],
      `license of ${LICENSE.length}`,
      undefined,
      { GEODE_LICENSE_DATA: LICENSE },
    );
    child.kill();

    expect(child.spawnargs.join(" ")).not.toContain(LICENSE_SIGNATURE);
    expect(logs()).toContain("license of");
    expect(logs()).not.toContain(LICENSE_SIGNATURE);

    vi.restoreAllMocks();
  });
});

describe("process tree", () => {
  test("kills a process and its descendants", async () => {
    const { child, grandchildPid } = await spawnNodeWithGrandchild();
    const exited = once(child, "exit");
    killProcessTree(pidOf(child));
    await exited;
    await vi.waitFor(() => {
      expect(isAlive(grandchildPid)).toBe(false);
    });

    expect(isAlive(pidOf(child))).toBe(false);
  });
});
