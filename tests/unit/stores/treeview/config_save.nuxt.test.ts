// Third party imports
import { describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";

// Local imports
import { recordDatabaseWrites } from "@ogw_tests/unit/helpers/database_writes";
import { setupActivePinia } from "@ogw_tests/utils";
import { treeviewConfigDb } from "@ogw_internal/database/accessors.js";
import { useTreeviewStore } from "@ogw_front/stores/treeview";

vi.setConfig({ testTimeout: 10_000 });

const BURST = 10;
const FIRST_WIDTH = 300;
const LAST_WIDTH = FIRST_WIDTH + BURST - 1;

describe("treeview config save", () => {
  setupActivePinia();

  // A resize or a scroll changes the config on every frame: one write per frame would queue every
  // Other database write behind them
  test("a burst of changes is saved once, with its last state", async () => {
    const treeviewStore = useTreeviewStore("viewer_1");
    await nextTick();
    const recorder = recordDatabaseWrites();

    for (let width = FIRST_WIDTH; width <= LAST_WIDTH; width += 1) {
      treeviewStore.panelWidth = width;
      // oxlint-disable-next-line no-await-in-loop -- each change lands on its own tick, as a drag does
      await nextTick();
    }
    await vi.waitFor(async () => {
      await expect(treeviewConfigDb().get("viewer_1")).resolves.toMatchObject({
        panelWidth: LAST_WIDTH,
      });
    });
    recorder.stop();

    expect(recorder.writes()).toBe(1);
  });
});
