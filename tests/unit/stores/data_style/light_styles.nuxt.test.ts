import { LINE, SURFACE } from "@ogw_tests/unit/helpers/hybrid_detail";
import {
  LINES_DEFAULT_COLOR,
  SURFACES_DEFAULT_COLOR,
} from "@ogw_front/utils/default_styles/constants";
import { beforeEach, describe, expect, test, vi } from "vitest";
import {
  componentLightColors,
  modelBoxLightColor,
} from "@ogw_internal/stores/data_style/light/model/light_colors";
import {
  meshLightStyle,
  meshMainElement,
} from "@ogw_internal/stores/data_style/light/mesh/light_style";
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
const SEE_THROUGH_RED = { red: RGB_MAX, green: 0, blue: 0, alpha: HALF };
const GREEN = { red: 0, green: RGB_MAX, blue: 0, alpha: 1 };
const BLUE = { red: 0, green: 0, blue: RGB_MAX, alpha: 1 };

describe("light view styles", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore("viewer_1").clear();
  });

  test("a component takes its own color, with its alpha", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateComponentStyle(MODEL_1, SURFACE, {
      coloring: { constant: SEE_THROUGH_RED },
    });

    expect(componentLightColors("viewer_1", MODEL_1, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: SEE_THROUGH_RED,
    });
  });

  test("a component without its own color takes its type group's", async () => {
    await useRemoteModelComponentStyleMutations("viewer_1").mutateModelComponentTypeRemoteStyle(
      MODEL_2,
      "Surface",
      {
        coloring: { constant: GREEN },
      },
    );

    expect(componentLightColors("viewer_1", MODEL_2, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: GREEN,
    });
  });

  test("a component without group color takes the model's color of its type", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MODEL_3, {
      surfaces: { coloring: { constant: BLUE } },
    });

    expect(componentLightColors("viewer_1", MODEL_3, { [SURFACE]: "Surface" })).toStrictEqual({
      [SURFACE]: BLUE,
    });
  });

  test("a component without any stored color takes its type's default", () => {
    expect(
      componentLightColors("viewer_1", MODEL_4, { [SURFACE]: "Surface", [LINE]: "Line" }),
    ).toStrictEqual({
      [SURFACE]: SURFACES_DEFAULT_COLOR,
      [LINE]: LINES_DEFAULT_COLOR,
    });
  });

  test("a model bounding box takes the model's surfaces color", async () => {
    expect(modelBoxLightColor("viewer_1", MODEL_5)).toStrictEqual(SURFACES_DEFAULT_COLOR);

    await useRemoteDataStyleState("viewer_1").mutateStyle(MODEL_5, {
      surfaces: { coloring: { constant: BLUE } },
    });

    expect(modelBoxLightColor("viewer_1", MODEL_5)).toStrictEqual(BLUE);
  });

  test("the main element of a mesh is the first of cells, polyhedra, polygons, edges, points", async () => {
    const dataStyleState = useRemoteDataStyleState("viewer_1");
    await dataStyleState.mutateStyle(MESH_6, { points: {}, edges: {}, polygons: {} });

    expect(meshMainElement("viewer_1", MESH_6)).toBe("polygons");

    await dataStyleState.mutateStyle(MESH_6, { polyhedra: {} });

    expect(meshMainElement("viewer_1", MESH_6)).toBe("polyhedra");
  });

  test("a grid's main element is its cells, even with a polyhedra style", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(GRID_10, {
      points: {},
      edges: {},
      cells: {},
      polyhedra: {},
    });

    expect(meshMainElement("viewer_1", GRID_10)).toBe("cells");
  });

  test("a point set's main element is its points", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_7, { points: {} });

    expect(meshMainElement("viewer_1", MESH_7)).toBe("points");
  });

  test("a mesh takes the color and opacity of its main element, its points size and edges width", async () => {
    await useRemoteDataStyleState("viewer_1").mutateStyle(MESH_8, {
      points: { size: POINT_SIZE },
      edges: { width: LINE_WIDTH },
      polygons: { coloring: { constant: SEE_THROUGH_RED } },
    });

    expect(meshLightStyle("viewer_1", MESH_8)).toStrictEqual({
      color: { red: RGB_MAX, green: 0, blue: 0 },
      opacity: HALF,
      pointSize: POINT_SIZE,
      lineWidth: LINE_WIDTH,
    });
  });

  test("a mesh without stored style is opaque white", () => {
    expect(meshLightStyle("viewer_1", MESH_9)).toStrictEqual({
      color: { red: RGB_MAX, green: RGB_MAX, blue: RGB_MAX },
      opacity: 1,
      pointSize: undefined,
      lineWidth: undefined,
    });
  });
});
