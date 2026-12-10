// Third party imports
import { beforeAll, describe, expect, test } from "vitest";
import { firstElement } from "@ogw_tests/integration/helpers/arrays";
import { nextTick } from "vue";

// Local imports
import { NO_DATA_RGB, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import {
  TEST_TIMEOUT_MS,
  file_name,
  geode_object,
} from "@ogw_tests/integration/helpers/data_style/model/common";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import { Status } from "@ogw_front/utils/status";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("model surfaces", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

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
        const result = dataStyleStore.setModelComponentRemoteActiveColoring(
          id,
          surface_id,
          coloringName,
        );

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceRemoteActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);

        await nextTick();

        expect(dataStyleStore.modelComponentLightColor(id, surface_id)).toStrictEqual(
          lightRgb(dataStyleStore.modelSurfaceRemoteColor(id, surface_id)),
        );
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
        await dataStyleStore.setModelSurfacesRemoteVertexAttributeName(id, [surface_id], "points");
        const coloringName = "vertex";
        const result = dataStyleStore.setModelComponentRemoteActiveColoring(
          id,
          surface_id,
          coloringName,
        );

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceRemoteActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);

        await nextTick();

        expect(dataStyleStore.modelComponentLightColor(id, surface_id)).toStrictEqual(NO_DATA_RGB);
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
        await dataStyleStore.setModelSurfacesRemotePolygonAttributeName(
          id,
          [surface_id],
          "test_attribute",
        );
        const coloringName = "polygon";
        const result = dataStyleStore.setModelComponentRemoteActiveColoring(
          id,
          surface_id,
          coloringName,
        );

        expect(result).toBeInstanceOf(Promise);

        await result;

        expect(dataStyleStore.modelSurfaceRemoteActiveColoring(id, surface_id)).toBe(coloringName);
        expect(viewerStore.status).toBe(Status.CONNECTED);

        await nextTick();

        expect(dataStyleStore.modelComponentLightColor(id, surface_id)).toStrictEqual(NO_DATA_RGB);
      },
      TEST_TIMEOUT_MS,
    );
  });
});
