// Node imports
import fs from "node:fs";
import path from "node:path";

// Local imports
import { IDLE_SCRIPT } from "@ogw_tests/unit/helpers/process";

const TOKEN_ENV = "OGW_MICROSERVICES_TOKEN";

// A node script that exits at once unless its environment holds the token, like a microservice
// That refuses every call without it
function tokenCheck(token: string): string {
  return `if (process.env.${TOKEN_ENV} !== ${JSON.stringify(token)}) { process.exit(1); }`;
}

// Prints "ready" when the environment holds the token (see runScript)
function tokenCheckingScript(token: string): string {
  return `${tokenCheck(token)} ${IDLE_SCRIPT}`;
}

// Writes an extension server entry that listens on PORT when the environment holds the token
// (see runExtensionServer)
function tokenCheckingEntry(folder: string, token: string): string {
  const entryPath = path.join(folder, "server.mjs");
  fs.writeFileSync(
    entryPath,
    `${tokenCheck(token)} console.log("Listening on http://localhost:" + process.env.PORT + "/"); setInterval(() => {}, 1000);`,
  );
  return entryPath;
}

export { tokenCheckingEntry, tokenCheckingScript };
