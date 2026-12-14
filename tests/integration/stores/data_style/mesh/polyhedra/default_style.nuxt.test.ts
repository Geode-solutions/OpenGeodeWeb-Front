// Third party imports
import { beforeAll, describe, expect, test } from "vitest";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { file_name, geode_object } from "@ogw_tests/integration/helpers/data_style/mesh/polyhedra";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polyhedra", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  test("polyhedra apply default style", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    const viewerStore = useViewerStore();
    const result = dataStyleStore.applyMeshPolyhedraRemoteStyle(id);

    expect(result).toBeInstanceOf(Promise);

    await result;

    expect(viewerStore.status).toBe(Status.CONNECTED);
  });
});
