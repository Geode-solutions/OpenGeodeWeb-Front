// Node imports
import child_process from "node:child_process";

// Third party imports
import { consola } from "consola";

// Local imports

function parentPids(): Map<number, number[]> {
  const output = child_process.execFileSync("ps", ["-A", "-o", "pid=,ppid="], {
    encoding: "utf8",
  });
  const childrenByParent = new Map<number, number[]>();
  for (const line of output.split("\n")) {
    const [pid, ppid] = line.trim().split(/\s+/u).map(Number);
    if (pid !== undefined && ppid !== undefined && !Number.isNaN(pid) && !Number.isNaN(ppid)) {
      const siblings = childrenByParent.get(ppid) ?? [];
      siblings.push(pid);
      childrenByParent.set(ppid, siblings);
    }
  }
  return childrenByParent;
}

function processTree(rootPid: number): number[] {
  const childrenByParent = parentPids();
  const tree = [rootPid];
  // The loop also visits the pids pushed while it runs
  for (const pid of tree) {
    tree.push(...(childrenByParent.get(pid) ?? []));
  }
  return tree;
}

// Kills a process and all its descendants at once, without letting them clean up
function killProcessTree(rootPid: number): void {
  if (process.platform === "win32") {
    child_process.spawnSync("taskkill", ["/PID", String(rootPid), "/T", "/F"]);
    return;
  }
  for (const pid of processTree(rootPid)) {
    try {
      process.kill(pid, "SIGKILL");
    } catch (error) {
      consola.debug(`[killProcessTree] pid=${pid} already gone`, error);
    }
  }
}

export { killProcessTree };
