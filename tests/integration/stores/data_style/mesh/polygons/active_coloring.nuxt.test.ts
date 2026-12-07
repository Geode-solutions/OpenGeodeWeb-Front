// Third party imports
import { beforeAll, describe, expect, test, vi } from "vitest";
import { nextTick } from "vue";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { NO_DATA_RGB, lightRgb } from "@ogw_tests/integration/helpers/data_style/light";
import { beforeAllTimeout, setupIntegrationTests } from "@ogw_tests/integration/setup";
import {
  default_polygon_attribute,
  default_vertex_attribute,
  file_name,
  geode_object,
  mesh_polygons_schemas,
} from "@ogw_tests/integration/helpers/data_style/mesh/polygons";
import { Status } from "@ogw_front/utils/status";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useFakeRenderWindow } from "@ogw_tests/unit/helpers/hybrid_scene";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshPolygonsColor } from "@ogw_internal/stores/data_style/light/mesh/polygons/color";
import { useLightMeshPolygonsOpacity } from "@ogw_internal/stores/data_style/light/mesh/polygons/opacity";
import { useViewerStore } from "@ogw_front/stores/viewer";

let id = "";

describe("mesh polygons", () => {
  beforeAll(async () => {
    ({ id } = await setupIntegrationTests(file_name, geode_object));
    // The light view draws the light viewable the back serves
    useFakeRenderWindow();
    await useHybridViewerStore().addItem(id);
  }, beforeAllTimeout);

  describe("polygons active coloring", () => {
    test("coloring color", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const coloringName = "constant";
      const result = dataStyleStore.setMeshPolygonsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolygonsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPolygonsColor().meshPolygonsLightColor(id)).toStrictEqual(
        lightRgb(dataStyleStore.meshPolygonsRemoteColor(id)),
      );
    });

    test("coloring vertex", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPolygonsRemoteVertexAttributeName(id, default_vertex_attribute.name);
      const coloringName = "vertex";
      const result = dataStyleStore.setMeshPolygonsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolygonsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPolygonsColor().meshPolygonsLightColor(id)).toStrictEqual(NO_DATA_RGB);
    });

    test("coloring vertex restores the opacity", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      await dataStyleStore.setMeshPolygonsRemoteActiveColoring(id, "vertex");
      const schema = mesh_polygons_schemas.opacity;
      const params = { id, opacity: dataStyleStore.meshPolygonsRemoteOpacity(id) };

      expect(spy).toHaveBeenCalledWith(
        { schema, params },
        {
          // oxlint-disable-next-line no-unsafe-assignment -- expect.any(Function) is untyped by design, this is a vitest matcher not a real callback.
          response_function: expect.any(Function),
        },
      );
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPolygonsOpacity().meshPolygonsLightOpacity(id)).toBe(
        dataStyleStore.meshPolygonsRemoteOpacity(id),
      );
    });

    test("coloring polygon", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      await dataStyleStore.setMeshPolygonsRemotePolygonAttributeName(id, default_polygon_attribute.name);
      const coloringName = "polygon";
      const result = dataStyleStore.setMeshPolygonsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(dataStyleStore.meshPolygonsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPolygonsColor().meshPolygonsLightColor(id)).toStrictEqual(NO_DATA_RGB);
    });

    test("coloring textures without textures", async () => {
      const dataStyleStore = useDataStyleStore();
      const viewerStore = useViewerStore();
      const spy = vi.spyOn(viewerStore, "request");
      const coloringName = "textures";
      const result = dataStyleStore.setMeshPolygonsRemoteActiveColoring(id, coloringName);

      expect(result).toBeInstanceOf(Promise);

      await result;

      expect(spy).not.toHaveBeenCalledWith(
        // oxlint-disable-next-line no-unsafe-assignment -- expect.objectContaining is untyped by design, this is a vitest matcher.
        expect.objectContaining({ schema: viewer_schemas.opengeodeweb_viewer.mesh.apply_textures }),
        // oxlint-disable-next-line no-unsafe-assignment -- expect.anything is untyped by design, this is a vitest matcher.
        expect.anything(),
      );
      expect(dataStyleStore.meshPolygonsRemoteActiveColoring(id)).toBe(coloringName);
      expect(viewerStore.status).toBe(Status.CONNECTED);
      await nextTick();
      expect(useLightMeshPolygonsColor().meshPolygonsLightColor(id)).toStrictEqual(
        lightRgb(dataStyleStore.meshPolygonsRemoteColor(id)),
      );
    });
  });
});
