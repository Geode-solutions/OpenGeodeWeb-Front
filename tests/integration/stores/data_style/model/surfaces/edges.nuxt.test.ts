// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  DEFAULT_NO_DATA_COLOR,
  EDGES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import {
  MAXIMUM_RANGE,
  MINIMUM_RANGE,
  SLEEP_MS,
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { assertNonEmpty } from "@ogw_tests/utils";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { getRGBPointsFromPreset } from "@ogw_front/utils/colormap";
import { sleep } from "@ogw_tests/integration/helpers/timing";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const model_surfaces_edges_schemas = viewer_schemas.opengeodeweb_viewer.model.surfaces.edges;
const EDGES_WIDTH = 5;

let id = "";

describe("model surfaces edges", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
  }, beforeAllTimeout);

  test(
    "default edges color sent to the viewer without styling the surfaces",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surface_ids = await dataStore.getSurfacesGeodeIds(id);
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, surface_ids);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.applyDefaultStyle(id);

      expect(spy).toHaveBeenCalledWith({
        schema: model_surfaces_edges_schemas.color,
        params: { viewer_id: "viewer_1", id, block_ids, color: EDGES_DEFAULT_COLOR },
      });

      for (const surface_id of surface_ids) {
        expect(dataStyleStore.modelSurfaceEdgesRemoteColor(id, surface_id)).toStrictEqual(
          EDGES_DEFAULT_COLOR,
        );
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "surfaces edges visibility and width",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surface_ids = await dataStore.getSurfacesGeodeIds(id);
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, surface_ids);
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelSurfacesEdgesRemoteVisibility(id, surface_ids, true);
      await dataStyleStore.setModelSurfacesEdgesRemoteWidth(id, surface_ids, EDGES_WIDTH);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_surfaces_edges_schemas.visibility,
          params: { viewer_id: "viewer_1", id, block_ids, visibility: true },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_surfaces_edges_schemas.width,
          params: { viewer_id: "viewer_1", id, block_ids, width: EDGES_WIDTH },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      for (const surface_id of surface_ids) {
        expect(dataStyleStore.modelSurfaceEdgesRemoteVisibility(id, surface_id)).toBe(true);
        expect(dataStyleStore.modelSurfaceEdgesRemoteWidth(id, surface_id)).toBe(EDGES_WIDTH);
      }

      expect(viewerStore.status).toBe(Status.CONNECTED);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "single surface edges color with opacity",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surface_id = firstElement(await dataStore.getSurfacesGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, [surface_id]);
      const color = { red: 255, green: 0, blue: 0, alpha: 0.5 };
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelSurfacesEdgesRemoteColor(id, [surface_id], color);
      await sleep(SLEEP_MS);

      expect(spy).toHaveBeenCalledWith(
        {
          schema: model_surfaces_edges_schemas.color,
          params: { viewer_id: "viewer_1", id, block_ids, color },
        },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(dataStyleStore.modelSurfaceEdgesRemoteColor(id, surface_id)).toStrictEqual(color);
      expect(dataStyleStore.modelSurfaceEdgesRemoteActiveColoring(id, surface_id)).toBe("constant");
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "surfaces edges vertex attribute",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const viewerStore = useViewerStore();
      const dataStore = useDataStore();
      const surfaceIds = assertNonEmpty(await dataStore.getSurfacesGeodeIds(id));
      const block_ids = await dataStore.getMeshComponentsBlockIds(id, surfaceIds);
      const name = "points";
      const colorMap = "batlow";
      await dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeName(id, surfaceIds, name);
      await dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeColorMap(
        id,
        surfaceIds,
        colorMap,
      );
      const spy = vi.spyOn(viewerStore, "request");
      spy.mockClear();
      await dataStyleStore.setModelSurfacesEdgesRemoteVertexAttributeRange(
        id,
        surfaceIds,
        MINIMUM_RANGE,
        MAXIMUM_RANGE,
      );
      await sleep(SLEEP_MS);
      const params = {
        viewer_id: "viewer_1",
        id,
        block_ids,
        name,
        item: 0,
        points: [...getRGBPointsFromPreset(colorMap)],
        minimum: MINIMUM_RANGE,
        maximum: MAXIMUM_RANGE,
        no_data_color: DEFAULT_NO_DATA_COLOR,
      };

      expect(spy).toHaveBeenCalledWith(
        { schema: model_surfaces_edges_schemas.attribute.vertex.attribute, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );

      const surface_id = firstElement(surfaceIds);

      expect(dataStyleStore.modelSurfaceEdgesRemoteActiveColoring(id, surface_id)).toBe("vertex");
      expect(dataStyleStore.modelSurfaceEdgesRemoteVertexAttributeName(id, surface_id)).toBe(name);
    },
    TEST_TIMEOUT_MS,
  );

  test(
    "model edges visibility overrides components edges",
    async () => {
      const dataStyleStore = useDataStyleStore("viewer_1");
      const dataStore = useDataStore();
      const surface_id = firstElement(await dataStore.getSurfacesGeodeIds(id));
      await dataStyleStore.setModelEdgesRemoteVisibility(id, false);
      await sleep(SLEEP_MS);

      expect(dataStyleStore.modelSurfaceEdgesRemoteVisibility(id, surface_id)).toBe(false);
    },
    TEST_TIMEOUT_MS,
  );
});
