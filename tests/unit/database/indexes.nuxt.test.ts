// Third party imports
import { describe, expect, test, vi } from "vitest";

// Local imports
import { cameraPositionsTable } from "@ogw_internal/database/tables/camera_positions";
import { currentInstance } from "@ogw_internal/database/database";
import { dataTable } from "@ogw_internal/database/tables/data";
import { modelComponentsRelationTable } from "@ogw_internal/database/tables/model_components_relation";
import { modelComponentsTable } from "@ogw_internal/database/tables/model_components";

vi.setConfig({ testTimeout: 10_000 });

// Each index is updated on every write of its table: only those a query reads are kept
describe("table indexes", () => {
  test.each([
    [dataTable.name, []],
    [modelComponentsTable.name, ["data_id", "[data_id+type]", "[data_id+viewer_id]"]],
    [modelComponentsRelationTable.name, ["data_id"]],
    [cameraPositionsTable.name, []],
  ])("%s indexes only what its queries read", (tableName, expectedIndexes) => {
    const { indexes } = currentInstance().table(tableName).schema;

    expect(indexes.map((index) => index.name).toSorted()).toStrictEqual(
      expectedIndexes.toSorted(),
    );
  });
});
