// Node imports
import fs from "node:fs";
import path from "node:path";

const TS_EXTENSION = ".ts";
const suitesFolder = path.resolve(import.meta.dirname, "..", "..", "browser", "suites");

// The suite files of tests/browser/suites, without extension, as the suites index names them
function suiteFiles(): string[] {
  return fs
    .readdirSync(suitesFolder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(TS_EXTENSION) && path.basename(file) !== `index${TS_EXTENSION}`)
    .map((file) => file.slice(0, -TS_EXTENSION.length).split(path.sep).join("/"))
    .toSorted();
}

export { suiteFiles };
