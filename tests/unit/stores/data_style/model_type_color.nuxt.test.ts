import { MODEL_ID, SURFACE, model } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStore } from "@ogw_front/stores/data";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useViewerStore } from "@ogw_front/stores/viewer";

vi.setConfig({ testTimeout: 10_000 });

const OTHER_SURFACE = "00000000-0000-0000-0000-00000000000d";
const RED = { red: RGB_MAX, green: 0, blue: 0, alpha: 1 };
const TRANSPARENT_GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 0.5 };

describe("color of a model component type", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStore().clear();
    await useDataStyleStore("viewer_1").clear();
    const otherSurface = {
      geode_id: OTHER_SURFACE,
      name: OTHER_SURFACE,
      type: "Surface",
      block_id: 4,
      is_active: true,
    };
    const twoSurfacesModel = {
      ...model,
      mesh_components: [...(model.mesh_components ?? []), otherSurface],
    };
    await useDataStore().addItem(twoSurfacesModel);
    await useDataStore().addComponents(twoSurfacesModel);
    vi.spyOn(useViewerStore(), "request").mockImplementation(async (_request, callbacks) => {
      await callbacks?.response_function?.({ colors: [] });
    });
  });

  test("follows the color given to all its components", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");

    await dataStyleStore.setModelSurfacesRemoteColor(
      MODEL_ID,
      [SURFACE, OTHER_SURFACE],
      TRANSPARENT_GREEN,
    );

    // With no component: the style of the type, which its menu shows
    expect(dataStyleStore.modelSurfaceRemoteColor(MODEL_ID)).toStrictEqual(TRANSPARENT_GREEN);
  });

  test("keeps its color when only some of its components get another one", async () => {
    const dataStyleStore = useDataStyleStore("viewer_1");
    await dataStyleStore.setModelSurfacesRemoteColor(
      MODEL_ID,
      [SURFACE, OTHER_SURFACE],
      TRANSPARENT_GREEN,
    );

    await dataStyleStore.setModelSurfacesRemoteColor(MODEL_ID, [SURFACE], RED);

    expect(dataStyleStore.modelSurfaceRemoteColor(MODEL_ID)).toStrictEqual(TRANSPARENT_GREEN);
    expect(dataStyleStore.modelSurfaceRemoteColor(MODEL_ID, SURFACE)).toStrictEqual(RED);
    expect(dataStyleStore.modelSurfaceRemoteColor(MODEL_ID, OTHER_SURFACE)).toStrictEqual(
      TRANSPARENT_GREEN,
    );
  });
});
