import { beforeEach, describe, expect, test, vi } from "vitest";
import { DEFAULT_NO_DATA_COLOR } from "@ogw_front/utils/default_styles/constants";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { attributeColoring } from "@ogw_tests/unit/helpers/attribute_coloring";
import { componentLightColors } from "@ogw_internal/stores/data_style/light/model/light_colors";
import { meshLightStyle } from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelComponentStyleMutations } from "@ogw_internal/stores/data_style/remote/model/common_mutations";

vi.setConfig({ testTimeout: 10_000 });

const HALF = 0.5;
const SEE_THROUGH_BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: HALF };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
const SEE_THROUGH_GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: HALF };
const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };
const NO_DATA_GREY = {
  red: DEFAULT_NO_DATA_COLOR.red,
  green: DEFAULT_NO_DATA_COLOR.green,
  blue: DEFAULT_NO_DATA_COLOR.blue,
  alpha: 1,
};
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const MODEL_1 = "no-data-model-1";
const MODEL_2 = "no-data-model-2";
const MODEL_3 = "no-data-model-3";
const MODEL_4 = "no-data-model-4";
const MESH_5 = "no-data-mesh-5";
const MESH_6 = "no-data-mesh-6";

describe("light no-data colors", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("a component colored by an attribute takes its no-data color, opaque without constant color", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(MODEL_1, SURFACE, {
      coloring: attributeColoring("vertex", SEE_THROUGH_BLUE),
    });

    expect(componentLightColors("viewer_1", MODEL_1, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: BLUE,
    });
  });

  test("an attribute without stored no-data color gives the default one", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(MODEL_2, SURFACE, {
      coloring: attributeColoring("polygon"),
    });

    expect(componentLightColors("viewer_1", MODEL_2, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: NO_DATA_GREY,
    });
  });

  test("a component of a type group colored by an attribute takes its no-data color", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateModelComponentTypeRemoteStyle(
      MODEL_3,
      "Surface",
      {
        coloring: attributeColoring("vertex", SEE_THROUGH_BLUE),
      },
    );

    expect(componentLightColors("viewer_1", MODEL_3, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: BLUE,
    });
  });

  test("random colors keep the component's own color", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(MODEL_4, SURFACE, {
      coloring: { active: "random", constant: GREEN },
    });

    expect(componentLightColors("viewer_1", MODEL_4, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: GREEN,
    });
  });

  test("a mesh colored by an attribute takes its no-data color and keeps its opacity", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_5, {
      polygons: {
        coloring: { ...attributeColoring("polygon", BLUE), constant: SEE_THROUGH_GREEN },
      },
    });

    const { color, opacity } = meshLightStyle("viewer_1", MESH_5);

    expect([color, opacity]).toStrictEqual([{ red: 0, green: 0, blue: RGB_MAX }, HALF]);
  });

  test("a textured mesh keeps its constant color", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_6, {
      polygons: { coloring: { active: "textures", constant: GREEN, textures: {} } },
    });

    expect(meshLightStyle("viewer_1", MESH_6).color).toStrictEqual({
      red: 0,
      green: RGB_MAX,
      blue: 0,
    });
  });
});
