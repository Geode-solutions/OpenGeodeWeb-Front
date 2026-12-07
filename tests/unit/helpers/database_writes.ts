// Third party imports
import { Dexie } from "dexie";

// Counts the committed database writes (one per read-write transaction) until stopped
function countDatabaseWrites(): { writes: () => number; stop: () => void } {
  let count = 0;
  function countWrite(): void {
    count += 1;
  }
  Dexie.on("storagemutated", countWrite);
  return {
    writes: (): number => count,
    stop: (): void => {
      Dexie.on("storagemutated").unsubscribe(countWrite);
    },
  };
}

export { countDatabaseWrites };
