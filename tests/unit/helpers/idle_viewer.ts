// Node imports
import child_process from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { once } from "node:events";

// Local imports
import type { NamedChildProcess } from "@geode/opengeodeweb-front/server/utils/scripts.ts";
import { microservicesMetadatasPath } from "@geode/opengeodeweb-front/server/utils/cleanup.ts";

interface ExitingNode {
  child: NamedChildProcess;
  exit: () => Promise<void>;
}

// A node process standing for the viewer: it exits with the given code when `exit` calls it
async function spawnExitingNode(exitCode: number): Promise<ExitingNode> {
  const script = `const s = require("node:http").createServer(() => process.exit(${exitCode})); s.listen(0, "127.0.0.1", () => console.log(s.address().port));`;
  const child = child_process.spawn(process.execPath, ["-e", script], {
    stdio: ["ignore", "pipe", "pipe"],
  });
  const output: unknown[] = await once(child.stdout, "data");
  const port = Number(String(output[0]).trim());
  async function exit(): Promise<void> {
    const exited = once(child, "exit");
    // The process exits before it answers
    http.get({ host: "127.0.0.1", port }).on("error", () => undefined);
    await exited;
  }
  return { child, exit };
}

function addBackMetadatas(projectFolderPath: string, port: number): void {
  const back = {
    type: "back",
    name: "back",
    port,
    url: `http://localhost:${port}/kill`,
    method: "POST",
  };
  fs.writeFileSync(
    microservicesMetadatasPath(projectFolderPath),
    JSON.stringify({ microservices: [back] }),
  );
}

export { addBackMetadatas, spawnExitingNode };
