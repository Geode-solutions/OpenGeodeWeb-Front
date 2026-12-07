// Third party imports
import { Dexie, type ObservabilitySet } from "dexie";

// The table of a part of a database write, e.g. "model_components" for "idb://Database/model_components/data_id"
function tableOfPart(part: string): string {
  return part.split("/")[3] ?? "";
}

// Records the committed database writes (one per read-write transaction) until stopped, and the tables they changed
function recordDatabaseWrites(): {
  writes: () => number;
  tables: () => string[];
  stop: () => void;
} {
  let count = 0;
  const tables = new Set<string>();
  function recordWrite(parts: ObservabilitySet): void {
    count += 1;
    for (const part of Object.keys(parts)) {
      tables.add(tableOfPart(part));
    }
  }
  Dexie.on("storagemutated", recordWrite);
  return {
    writes: (): number => count,
    tables: (): string[] => [...tables].toSorted(),
    stop: (): void => {
      Dexie.on("storagemutated").unsubscribe(recordWrite);
    },
  };
}

export { recordDatabaseWrites };
