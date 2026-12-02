// oxlint-disable max-lines
// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";

// Local imports
import { assertDefined, assertNonEmpty } from "@ogw_tests/utils";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local constants
const model_blocks_schemas = viewer_schemas.opengeodeweb_viewer.model.blocks;
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const MINIMUM_RANGE = 10;
const MAXIMUM_RANGE = 20;

async function sleep(milliseconds: number): Promise<void> {
  // oxlint-disable-next-line promise/avoid-new
  await new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

let id = "";
let projectFolderPath = "";

describe("model blocks", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("blocks visibility", () => {
    test("visibility false", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const component_block_ids = await dataStore.getMeshComponentsBlockIds(id, block_ids);
      const visibility = false;
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelBlocksVisibility(id, block_ids, visibility);

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);
      const schema = model_blocks_schemas.visibility;
      const params = { viewer_id: "viewer_1", id, block_ids: component_block_ids, visibility };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const block_id of block_ids) {
        expect(dataStyleStore.modelBlockVisibility(id, block_id)).toBe(visibility);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("blocks color", () => {
    test("color red", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const component_block_ids = await dataStore.getMeshComponentsBlockIds(id, block_ids);
      const color = { red: 255, green: 0, blue: 0, alpha: 1 };
      const spy = vi.spyOn(viewerStore, "request");
      await dataStyleStore.setModelBlocksColor(id, block_ids, color);
      await sleep(SLEEP_MS);
      const schema = model_blocks_schemas.color;
      const params = {
        viewer_id: "viewer_1",
        id,
        block_ids: component_block_ids,
        color,
        color_mode: "constant",
      };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const block_id of block_ids) {
        expect(dataStyleStore.modelBlockColor(id, block_id)).toStrictEqual(color);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("blocks vertex attribute", () => {
    test("coloring vertex attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const block_id of blockIds) {
        expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const component_block_ids = await dataStore.getMeshComponentsBlockIds(id, blockIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await dataStyleStore.setModelBlocksVertexAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksVertexAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_blocks_schemas.attribute.vertex.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: component_block_ids,
          name: "points",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute points and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");
      await dataStyleStore.setModelBlocksVertexAttributeItem(id, blockIds, 2);

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksVertexAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelBlocksVertexAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksVertexAttributeColorMap(id, block_id)).toBe("budaS");
    });

    test("stored configs 3 - select unique_vertices", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "unique_vertices");
      await dataStyleStore.setModelBlocksVertexAttributeItem(id, blockIds, 0);

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("unique_vertices");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(0);
    });

    test("stored configs 4 - switch back to points and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, blockIds, "points");

      expect(dataStyleStore.modelBlocksVertexAttributeName(id, block_id)).toBe("points");
      expect(dataStyleStore.modelBlocksVertexAttributeItem(id, block_id)).toBe(2);
      expect(dataStyleStore.modelBlocksVertexAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksVertexAttributeColorMap(id, block_id)).toBe("budaS");
    });
  });

  describe("blocks polyhedron attribute", () => {
    test("coloring polyhedron attribute — no request until range+colormap set", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      const result = dataStyleStore.setModelBlocksPolyhedronAttributeName(
        id,
        blockIds,
        "test_attribute",
      );

      expect(result).toBeInstanceOf(Promise);

      await result;
      await sleep(SLEEP_MS);

      // No request sent yet since minimum/maximum/colorMap are still undefined
      expect(spy).not.toHaveBeenCalled();

      for (const block_id of blockIds) {
        expect(dataStyleStore.modelBlocksPolyhedronAttributeName(id, block_id)).toBe(
          "test_attribute",
        );
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring polyhedron attribute — request sent when all params defined", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const component_block_ids = await dataStore.getMeshComponentsBlockIds(id, blockIds);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelBlocksPolyhedronAttributeName(id, blockIds, "test_attribute");
      await dataStyleStore.setModelBlocksPolyhedronAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksPolyhedronAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);
      const lastCall = assertDefined(spy.mock.calls.at(-1));

      expect(lastCall[0].schema).toStrictEqual(model_blocks_schemas.attribute.polyhedron.attribute);
      expect(lastCall[0].params).toStrictEqual(
        expect.objectContaining({
          id,
          block_ids: component_block_ids,
          name: "test_attribute",
          item: 0,
          minimum: MINIMUM_RANGE,
          maximum: MAXIMUM_RANGE,
          no_data_color: DEFAULT_NO_DATA_COLOR,
        }),
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("stored configs 1 - select attribute tetrahedron_vertices and item 2", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksPolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_vertices",
      );
      await dataStyleStore.setModelBlocksPolyhedronAttributeItem(id, blockIds, 2);

      expect(dataStyleStore.modelBlocksPolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_vertices",
      );
      expect(dataStyleStore.modelBlocksPolyhedronAttributeItem(id, block_id)).toBe(2);
    });

    test("stored configs 2 - set range and colormap", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksPolyhedronAttributeRange(
        id,
        blockIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await dataStyleStore.setModelBlocksPolyhedronAttributeColorMap(id, blockIds, "budaS");
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelBlocksPolyhedronAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksPolyhedronAttributeColorMap(id, block_id)).toBe("budaS");
    });

    test("stored configs 3 - select tetrahedron_adjacents", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksPolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_adjacents",
      );
      await dataStyleStore.setModelBlocksPolyhedronAttributeItem(id, blockIds, 0);

      expect(dataStyleStore.modelBlocksPolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_adjacents",
      );
      expect(dataStyleStore.modelBlocksPolyhedronAttributeItem(id, block_id)).toBe(0);
    });

    test("stored configs 4 - switch back to tetrahedron_vertices and verify restoration", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const blockIds = assertNonEmpty(await dataStore.getBlocksGeodeIds(id));
      const block_id = assertDefined(blockIds[0]);
      await dataStyleStore.setModelBlocksPolyhedronAttributeName(
        id,
        blockIds,
        "tetrahedron_vertices",
      );

      expect(dataStyleStore.modelBlocksPolyhedronAttributeName(id, block_id)).toBe(
        "tetrahedron_vertices",
      );
      expect(dataStyleStore.modelBlocksPolyhedronAttributeItem(id, block_id)).toBe(2);
      expect(dataStyleStore.modelBlocksPolyhedronAttributeRange(id, block_id)).toStrictEqual([
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      ]);
      expect(dataStyleStore.modelBlocksPolyhedronAttributeColorMap(id, block_id)).toBe("budaS");
    });
  });

  describe("blocks style", () => {
    test("blocks apply style", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const result = dataStyleStore.applyModelBlocksStyle(id);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });

  describe("block component active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      const coloringName = "constant";
      const result = dataStyleStore.setModelComponentActiveColoring(id, block_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      await dataStyleStore.setModelBlocksVertexAttributeName(id, [block_id], "points");
      const coloringName = "vertex";
      const result = dataStyleStore.setModelComponentActiveColoring(id, block_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });

    test("coloring polyhedron", async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const block_ids = await dataStore.getBlocksGeodeIds(id);
      const block_id = assertDefined(block_ids[0]);
      await dataStyleStore.setModelBlocksPolyhedronAttributeName(id, [block_id], "test_attribute");
      const coloringName = "polyhedron";
      const result = dataStyleStore.setModelComponentActiveColoring(id, block_id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.modelBlockActiveColoring(id, block_id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
    });
  });
});
