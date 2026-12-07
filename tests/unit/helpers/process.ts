// Node imports
import child_process from "node:child_process";
import { once } from "node:events";

// A node process that prints "ready", then waits forever (the microservices run with --timeout 0)
const READY_MESSAGE = "ready";
const IDLE_SCRIPT = `console.log("${READY_MESSAGE}"); setInterval(() => {}, 1000);`;

function pidOf(child: child_process.ChildProcess): number {
  if (child.pid === undefined) {
    throw new Error("The process did not start");
  }
  return child.pid;
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ESRCH") {
      return false;
    }
    throw error;
  }
}

async function spawnIdleNode(): Promise<child_process.ChildProcess> {
  const child = child_process.spawn(process.execPath, ["-e", IDLE_SCRIPT], { stdio: "ignore" });
  await once(child, "spawn");
  return child;
}

// A node process whose own child (pid printed on stdout) also waits forever
async function spawnNodeWithGrandchild(): Promise<{
  child: child_process.ChildProcess;
  grandchildPid: number;
}> {
  const script = `const c = require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(IDLE_SCRIPT)}], { stdio: "ignore" }); console.log(c.pid); setInterval(() => {}, 1000);`;
  const child = child_process.spawn(process.execPath, ["-e", script], {
    stdio: ["ignore", "pipe", "ignore"],
  });
  const output: unknown[] = await once(child.stdout, "data");
  return { child, grandchildPid: Number(String(output[0]).trim()) };
}

export { READY_MESSAGE, IDLE_SCRIPT, isAlive, pidOf, spawnIdleNode, spawnNodeWithGrandchild };
