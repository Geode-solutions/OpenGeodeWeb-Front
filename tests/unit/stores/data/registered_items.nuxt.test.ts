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
    const DATA_ID = "data";

    function newItem(overrides: Partial<NewDataItem>): NewDataItem {
      return {
        data_id: DATA_ID,
        geode_id: DATA_ID,
        name: DATA_ID,
        viewer_object_type: "mesh",
        geode_object_type: "PointSet3D",
        ...overrides,
      };
    }

    beforeEach(() => {
      const viewerStore = useViewerStore();
      viewerStore.request = mockAs<typeof viewerStore.request>(vi.fn().mockResolvedValue({}));
    });

    test("a data is shown in its default CRS once registered", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(newItem({ default_crs: { name: "points", dimension: 1 } }));

      await dataStore.registerObject(DATA_ID, DATA_ID);

      expect(sentSchemas()).toStrictEqual([
        viewer_schemas.opengeodeweb_viewer.generic.register,
        viewer_schemas.opengeodeweb_viewer.generic.display_crs,
      ]);
      expect(vi.mocked(useViewerStore().request).mock.calls[1]?.[0].params).toStrictEqual({
        id: DATA_ID,
        dimension: 1,
        crs_name: "points",
      });
    });

    test("a data is shown in the CRS chosen in its list rather than its default one", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(newItem({ default_crs: { name: "position_3D", dimension: 3 } }));
      await dataStore.updateItem(DATA_ID, { displayed_crs: { name: "points", dimension: 1 } });

      await dataStore.registerObject(DATA_ID, DATA_ID);

      expect(vi.mocked(useViewerStore().request).mock.calls[1]?.[0].params).toStrictEqual({
        id: DATA_ID,
        dimension: 1,
        crs_name: "points",
      });
    });

    test("a failed display crs leaves the data registered, to be deregistered", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(newItem({ default_crs: { name: "points", dimension: 3 } }));
      const viewerStore = useViewerStore();
      viewerStore.request = mockAs<typeof viewerStore.request>(
        vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("display_crs")),
      );

      await expect(dataStore.registerObject(DATA_ID, DATA_ID)).rejects.toThrow("display_crs");

      expect(dataStore.isRegistered(DATA_ID)).toBe(true);
    });

    test("a data without CRS is only registered", async () => {
      const dataStore = useDataStore();
      await dataStore.addItem(newItem({}));

      await dataStore.registerObject(DATA_ID, DATA_ID);

      expect(sentSchemas()).toStrictEqual([viewer_schemas.opengeodeweb_viewer.generic.register]);
    });
  });
});
