import { LINE, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  componentLightColors,
  modelBoxLightColor,
} from "@ogw_internal/stores/data_style/light/model/light_colors";
import {
  meshLightStyle,
  meshMainElement,
} from "@ogw_internal/stores/data_style/light/mesh/light_style";
import { LINES_DEFAULT_COLOR } from "@ogw_front/utils/default_styles/constants";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteModelComponentStyleMutations } from "@ogw_internal/stores/data_style/remote/model/common_mutations";

vi.setConfig({ testTimeout: 10_000 });

// Each test styles its own data: the styles cache empties only once the database is observed cleared
const MODEL_1 = "model-1";
const MODEL_2 = "model-2";
const MODEL_3 = "model-3";
const MODEL_4 = "model-4";
const MODEL_5 = "model-5";
const MESH_6 = "mesh-6";
const MESH_7 = "mesh-7";
const MESH_8 = "mesh-8";
const MESH_9 = "mesh-9";
const GRID_10 = "grid-10";
const HALF = 0.5;
const POINT_SIZE = 4;
const LINE_WIDTH = 3;
const LINES_GREY = LINES_DEFAULT_COLOR.red;
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };

describe("light view styles", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore().clear();
  });

  test("a component takes its own color, without its alpha", async () => {
    await useRemoteModelComponentStyleMutations().mutateComponentStyle(MODEL_1, SURFACE, {
      coloring: { constant: SEE_THROUGH_RED },
    });

    expect(componentLightColors(MODEL_1, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: { red: RGB_MAX, green: 0, blue: 0 },
    });
  });

  test("a component without its own color takes its type group's", async () => {
    await useRemoteModelComponentStyleMutations().mutateModelComponentTypeRemoteStyle(
      MODEL_2,
      "Surface",
      {
        coloring: { constant: GREEN },
      },
    );

    expect(componentLightColors(MODEL_2, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: { red: 0, green: RGB_MAX, blue: 0 },
    });
  });

  test("a component without group color takes the model's color of its type", async () => {
    await useRemoteDataStyleState().mutateStyle(MODEL_3, {
      surfaces: { coloring: { constant: BLUE } },
    });

    expect(componentLightColors(MODEL_3, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: { red: 0, green: 0, blue: RGB_MAX },
    });
  });

  test("a component without any stored color takes its type's default", () => {
    expect(componentLightColors(MODEL_4, { [SURFACE]: "Surface", [LINE]: "Line" })).toStrictEqual({
      [SURFACE]: { red: RGB_MAX, green: RGB_MAX, blue: RGB_MAX },
      [LINE]: { red: LINES_GREY, green: LINES_GREY, blue: LINES_GREY },
    });
  });

  test("a model bounding box takes the model's surfaces color", async () => {
    expect(modelBoxLightColor(MODEL_5)).toStrictEqual({
      red: RGB_MAX,
      green: RGB_MAX,
      blue: RGB_MAX,
    });

    await useRemoteDataStyleState().mutateStyle(MODEL_5, {
      surfaces: { coloring: { constant: BLUE } },
    });

    expect(modelBoxLightColor(MODEL_5)).toStrictEqual({ red: 0, green: 0, blue: RGB_MAX });
  });

  test("the main element of a mesh is the first of cells, polyhedra, polygons, edges, points", async () => {
    const dataStyleState = useRemoteDataStyleState();
    await dataStyleState.mutateStyle(MESH_6, { points: {}, edges: {}, polygons: {} });

    expect(meshMainElement(MESH_6)).toBe("polygons");

    await dataStyleState.mutateStyle(MESH_6, { polyhedra: {} });

    expect(meshMainElement(MESH_6)).toBe("polyhedra");
  });

  test("a grid's main element is its cells, even with a polyhedra style", async () => {
    await useRemoteDataStyleState().mutateStyle(GRID_10, {
      points: {},
      edges: {},
      cells: {},
      polyhedra: {},
    });

    expect(meshMainElement(GRID_10)).toBe("cells");
  });

  test("a point set's main element is its points", async () => {
    await useRemoteDataStyleState().mutateStyle(MESH_7, { points: {} });

    expect(meshMainElement(MESH_7)).toBe("points");
  });

  test("a mesh takes the color and opacity of its main element, its points size and edges width", async () => {
    await useRemoteDataStyleState().mutateStyle(MESH_8, {
      points: { size: POINT_SIZE },
      edges: { width: LINE_WIDTH },
      polygons: { coloring: { constant: SEE_THROUGH_RED } },
    });

    expect(meshLightStyle(MESH_8)).toStrictEqual({
      color: { red: RGB_MAX, green: 0, blue: 0 },
      opacity: HALF,
      pointSize: POINT_SIZE,
      lineWidth: LINE_WIDTH,
    });
  });

  test("a mesh without stored style is opaque white", () => {
    expect(meshLightStyle(MESH_9)).toStrictEqual({
      color: { red: RGB_MAX, green: RGB_MAX, blue: RGB_MAX },
      opacity: 1,
      pointSize: undefined,
      lineWidth: undefined,
    });
  });
});
