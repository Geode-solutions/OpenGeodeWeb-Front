// Node imports
import child_process, { type ChildProcess } from "node:child_process";

// Third party imports
import { consola } from "consola";

// Local imports

// The microservices run with --timeout 0, except the viewer in the browser mode, which only exits after a while
// Without any page: without this registry they outlive the server that spawned them.
// In dev, Nitro runs in a worker thread where the signal listeners below never fire: the cleanup then relies on
// The Nitro close hook (../plugins/child_cleanup.ts) and on the exit event.
const CLEANUP_SIGNALS: readonly NodeJS.Signals[] = ["SIGINT", "SIGTERM", "SIGHUP"];
const children = new Set<ChildProcess>();
let handlersInstalled = false;

function killChild(child: ChildProcess): void {
  const { pid } = child;
  if (pid === undefined || child.exitCode !== null || child.signalCode !== null) {
    return;
  }
  try {
    if (process.platform === "win32") {
      child_process.spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"]);
    } else {
      process.kill(pid, "SIGTERM");
    }
  } catch (error) {
    consola.warn(`[child_registry] failed to kill pid=${pid}`, error);
  }
}

function killAllChildren(): void {
  for (const child of children) {
    killChild(child);
  }
  children.clear();
}

// Nitro's graceful shutdown listens to SIGINT and SIGTERM and exits by itself. When no one else listens, the
// Signal is raised again without this handler, so that the process ends as it would have without it.
function onSignal(signal: NodeJS.Signals): void {
  killAllChildren();
  if (process.listenerCount(signal) === 1) {
    process.removeListener(signal, onSignal);
    process.kill(process.pid, signal);
  }
}

function installCleanupHandlers(): void {
  if (handlersInstalled) {
    return;
  }
  handlersInstalled = true;
  process.once("exit", killAllChildren);
  for (const signal of CLEANUP_SIGNALS) {
    process.on(signal, onSignal);
  }
}

function registerChild(child: ChildProcess): void {
  installCleanupHandlers();
  children.add(child);
  child.once("exit", () => {
    children.delete(child);
  });
}

export { killAllChildren, killChild, registerChild };
