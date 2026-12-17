// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import {
  FREE,
  INNER,
  OUTER_0,
  OUTER_1,
  OUTER_BLOCK_IDS,
  setupBoundarySurfacesMocks,
  twoBlocksModel,
} from "@ogw_tests/unit/helpers/boundary_surfaces";
import type { GeodeObjectType } from "@geode/opengeodeweb-microservice/data_types";
import { SURFACES_DEFAULT_COLOR } from "@ogw_front/utils/default_styles/constants";
import { importItem } from "@ogw_front/utils/import_item";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";

vi.setConfig({ testTimeout: 10_000 });

const viewerSchemas = viewer_schemas.opengeodeweb_viewer;

const BOUNDARY_SURFACES_OPACITY = 0.8;

describe("boundary surfaces default style on import", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
  });

  test.each<GeodeObjectType>(["ImplicitStructuralModel", "ImplicitCrossSection"])(
    "hides the boundary surfaces of an %s",
    async (geodeObjectType) => {
      const modelId = `implicit-${geodeObjectType}`;
      const { viewerRequest } = setupBoundarySurfacesMocks();
      const dataStyleStore = useDataStyleStore("viewer_1");

      await importItem(twoBlocksModel(modelId, geodeObjectType));

      expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, OUTER_0)).toBe(false);
      expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, OUTER_1)).toBe(false);
      expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, INNER)).toBe(true);
      expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, FREE)).toBe(true);
      // oxlint-disable-next-line vitest/max-expects -- the viewer must hide them too.
      expect(viewerRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          schema: viewerSchemas.model.surfaces.visibility,
          params: {
            viewer_id: "viewer_1",
            id: modelId,
            block_ids: OUTER_BLOCK_IDS,
            visibility: false,
          },
        }),
        expect.anything(),
      );
    },
  );

  test("draws the boundary surfaces of a BRep at 0.8 opacity", async () => {
    const modelId = "brep";
    const { viewerRequest } = setupBoundarySurfacesMocks();
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(twoBlocksModel(modelId, "BRep"));

    const translucent = { ...SURFACES_DEFAULT_COLOR, alpha: BOUNDARY_SURFACES_OPACITY };

    expect(dataStyleStore.modelSurfaceRemoteColor(modelId, OUTER_0)).toStrictEqual(translucent);
    expect(dataStyleStore.modelSurfaceRemoteColor(modelId, OUTER_1)).toStrictEqual(translucent);
    expect(dataStyleStore.modelSurfaceRemoteColor(modelId, INNER)).toStrictEqual(
      SURFACES_DEFAULT_COLOR,
    );
    expect(dataStyleStore.modelSurfaceRemoteColor(modelId, FREE)).toStrictEqual(
      SURFACES_DEFAULT_COLOR,
    );
    // oxlint-disable-next-line vitest/max-expects -- the boundary surfaces stay visible.
    expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, OUTER_0)).toBe(true);
    // oxlint-disable-next-line vitest/max-expects -- the viewer must draw them translucent too.
    expect(viewerRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        schema: viewerSchemas.model.surfaces.color,
        params: {
          viewer_id: "viewer_1",
          id: modelId,
          block_ids: OUTER_BLOCK_IDS,
          color_mode: "constant",
          color: translucent,
        },
      }),
      expect.anything(),
    );
  });

  test("leaves the surfaces of other models alone", async () => {
    const modelId = "structural-model";
    setupBoundarySurfacesMocks();
    const dataStyleStore = useDataStyleStore("viewer_1");

    await importItem(twoBlocksModel(modelId, "StructuralModel"));

    expect(dataStyleStore.modelSurfaceRemoteVisibility(modelId, OUTER_0)).toBe(true);
    expect(dataStyleStore.modelSurfaceRemoteColor(modelId, OUTER_0)).toStrictEqual(
      SURFACES_DEFAULT_COLOR,
    );
  });
});
