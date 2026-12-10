// Third party imports
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { cleanupBackend } from "@ogw_server/utils/cleanup";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_surfaces_schemas = viewer_schemas.opengeodeweb_viewer.model.surfaces;
const file_name = "test.og_brep";
const geode_object = "BRep";
const SLEEP_MS = 200;
const TEST_TIMEOUT_MS = 15_000;

let id = "";
let projectFolderPath = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id, projectFolderPath } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  afterAll(async () => {
    await cleanupBackend(projectFolderPath);
  });

  describe("surfaces visibility", () => {
    test(
      "visibility true",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, surface_ids);
        const visibility = true;
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const result = dataStyleStore.setModelSurfacesVisibility(id, surface_ids, visibility);

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);
        const schema = model_surfaces_schemas.visibility;
        const params = { id, block_ids: surface_viewer_ids, visibility };

        expect(spy).toHaveBeenCalledWith(
          { schema, params },
          {
            // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
            response_function: expect.any(Function),
          },
        );

        for (const surface_id of surface_ids) {
          expect(dataStyleStore.modelSurfaceVisibility(id, surface_id)).toBe(visibility);
        }

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });

  describe("surfaces color", () => {
    test(
      "color red",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_viewer_ids = await dataStore.getMeshComponentsViewerIds(id, surface_ids);
        const color = { red: 255, green: 0, blue: 0, alpha: 1 };
        const spy = vi.spyOn(viewerStore, "request");
        spy.mockClear();
        const result = dataStyleStore.setModelSurfacesColor(id, surface_ids, color);

        expect(result).toBeInstanceOf(Promise);

        await result;
        await sleep(SLEEP_MS);
        const schema = model_surfaces_schemas.color;
        const params = { id, block_ids: surface_viewer_ids, color, color_mode: "constant" };

        expect(spy).toHaveBeenCalledWith(
          { schema, params },
          {
            // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
            response_function: expect.any(Function),
          },
        );

        for (const surface_id of surface_ids) {
          expect(dataStyleStore.modelSurfaceColor(id, surface_id)).toStrictEqual(color);
        }

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });

  describe("surfaces style", () => {
    test(
      "surfaces apply style",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const result = dataStyleStore.applyModelSurfacesStyle(id);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });

  describe("surface component active coloring", () => {
    test(
      "coloring color",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        const coloringName = "constant";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring vertex",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        await dataStyleStore.setModelSurfacesVertexAttributeName(id, [surface_id], "points");
        const coloringName = "vertex";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );

    test(
      "coloring polygon",
      async () => {
        const dataStyleStore = useDataStyleStore();
        const viewerStore = useViewerStore();
        const dataStore = useDataStore();
        const surface_ids = await dataStore.getSurfacesGeodeIds(id);
        const surface_id = firstElement(surface_ids);
        await dataStyleStore.setModelSurfacesPolygonAttributeName(
          id,
          [surface_id],
          "test_attribute",
        );
        const coloringName = "polygon";
        const result = dataStyleStore.setModelComponentActiveColoring(id, surface_id, coloringName);

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);
      },
      TEST_TIMEOUT_MS,
    );
  });
});
