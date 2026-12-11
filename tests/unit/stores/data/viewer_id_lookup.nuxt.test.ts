// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { LINE, MODEL_ID, SURFACE, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";

vi.setConfig({ testTimeout: 10_000 });

// Every model numbers its components from 1: the other models hold the same viewer ids
const OTHER_MODELS = [MODEL_ID, "model-2", "model-3"];
// Sorted after the others: a scan of every model meets it last
const PICKED_MODEL = "model-9";
const SURFACE_VIEWER_ID = 1;
const LINE_VIEWER_ID = 2;

describe("component lookup by viewer id", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStore = useDataStore();
    await dataStore.clear();
    for (const dataId of [...OTHER_MODELS, PICKED_MODEL]) {
      // oxlint-disable-next-line no-await-in-loop -- a few models, set up one after another
      await dataStore.addComponents({ ...model, data_id: dataId });
    }
  });

  // Looked up on every pick: walking through the components of every model to keep those of one grows
  // With the project
  test("a picked component reads only the components of its model", async () => {
    const walked = vi.spyOn(IDBCursor.prototype, "continue");

    const component = await useDataStore().getComponentByViewerId(PICKED_MODEL, SURFACE_VIEWER_ID);
    const steps = walked.mock.calls.length;
    walked.mockRestore();

    expect(component).toMatchObject({ data_id: PICKED_MODEL, geode_id: SURFACE });
    expect(steps).toBeLessThanOrEqual(1);
  });

  test("picked components read only the components of their model", async () => {
    const walked = vi.spyOn(IDBCursor.prototype, "continue");

    const components = await useDataStore().getComponentsByViewerIds(PICKED_MODEL, [
      SURFACE_VIEWER_ID,
      LINE_VIEWER_ID,
    ]);
    const steps = walked.mock.calls.length;
    walked.mockRestore();

    expect(components.map((component) => component.geode_id).toSorted()).toStrictEqual(
      [SURFACE, LINE].toSorted(),
    );
    expect(steps).toBeLessThanOrEqual(components.length);
  });
});
