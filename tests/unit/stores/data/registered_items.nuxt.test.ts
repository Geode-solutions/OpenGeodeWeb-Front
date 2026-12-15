// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { type NewDataItem, useDataStore } from "@ogw_front/stores/data";
import { addItems, registeredIds } from "@ogw_tests/unit/helpers/data_store";
import { mockAs, setupActivePinia } from "@ogw_tests/utils";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

function sentSchemas(): unknown[] {
  return vi.mocked(useViewerStore().request).mock.calls.map(([request]) => request.schema);
}

describe("useDataStore - collections", () => {
  setupActivePinia();

  beforeEach(async () => {
    const dataStore = useDataStore();
    await dataStore.clear();
  });

  describe("registeredItems", () => {
    beforeEach(() => {
      const viewerStore = useViewerStore();
      viewerStore.request = mockAs<typeof viewerStore.request>(vi.fn().mockResolvedValue({}));
    });

    test("only lists the items registered in the viewer", async () => {
      const dataStore = useDataStore();
      await addItems(["registered", "pending"]);
      await dataStore.registerObject("registered", "registered");

      await vi.waitFor(() => {
        expect(registeredIds(dataStore.registeredItems)).toStrictEqual(["registered"]);
      });

      expect(dataStore.isRegistered("pending")).toBe(false);
    });

    test("updates when an item is registered or deregistered", async () => {
      const dataStore = useDataStore();
      await addItems(["first", "second"]);
      await dataStore.registerObject("first", "first");
      await dataStore.registerObject("second", "second");
      await vi.waitFor(() => {
        expect(registeredIds(dataStore.registeredItems)).toStrictEqual(["first", "second"]);
      });

      await dataStore.deregisterObject("first");

      expect(registeredIds(dataStore.registeredItems)).toStrictEqual(["second"]);
    });

    test("is emptied by clear", async () => {
      const dataStore = useDataStore();
      await addItems(["registered"]);
      await dataStore.registerObject("registered", "registered");

      await dataStore.clear();

      expect(dataStore.isRegistered("registered")).toBe(false);
    });
  });

  describe("displayed CRS", () => {
    const WELL_ID = "well";

    function wellItem(overrides: Partial<NewDataItem>): NewDataItem {
      return {
        data_id: WELL_ID,
        geode_id: WELL_ID,
        name: WELL_ID,
        viewer_object_type: "model",
        geode_object_type: "Well",
        ...overrides,
      };
    }

    beforeEach(() => {
      const viewerStore = useViewerStore();
      viewerStore.request = mockAs<typeof viewerStore.request>(vi.fn().mockResolvedValue({}));
    });

    test("a well with a 3D default CRS is shown in it once registered", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(wellItem({ default_crs: { name: "position_3D", dimension: 3 } }));

      await dataStore.registerObject(WELL_ID, WELL_ID);

      expect(sentSchemas()).toStrictEqual([
        viewer_schemas.opengeodeweb_viewer.generic.register,
        viewer_schemas.opengeodeweb_viewer.model.display_crs,
      ]);
      expect(vi.mocked(useViewerStore().request).mock.calls[1]?.[0].params).toStrictEqual({
        id: WELL_ID,
        crs_name: "position_3D",
      });
    });

    test("a failed display crs leaves the well registered, to be deregistered", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(wellItem({ default_crs: { name: "position_3D", dimension: 3 } }));
      const viewerStore = useViewerStore();
      viewerStore.request = mockAs<typeof viewerStore.request>(
        vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("display_crs")),
      );

      await expect(dataStore.registerObject(WELL_ID, WELL_ID)).rejects.toThrow("display_crs");

      expect(dataStore.isRegistered(WELL_ID)).toBe(true);
    });

    test.each<Partial<NewDataItem>>([
      { default_crs: { name: "measured_depth", dimension: 1 } },
      { geode_object_type: "Section", default_crs: { name: "position_3D", dimension: 3 } },
    ])("%o is only registered", async (overrides) => {
      const dataStore = useDataStore();
      await dataStore.addItem(wellItem(overrides));

      await dataStore.registerObject(WELL_ID, WELL_ID);

      expect(sentSchemas()).toStrictEqual([viewer_schemas.opengeodeweb_viewer.generic.register]);
    });
  });
});
