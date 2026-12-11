import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshBase } from "@ogw_internal/stores/data_style/light/mesh/base_style";
import { useLightMeshEdgesWidth } from "@ogw_internal/stores/data_style/light/mesh/edges/width";
import { useLightMeshPointsSize } from "@ogw_internal/stores/data_style/light/mesh/points/size";

vi.setConfig({ testTimeout: 10_000 });

const RED_RGB = { red: RGB_MAX, green: 0, blue: 0 };
const SIZE = 3;
const MESH = "mesh";

describe("light mesh getters", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore().clear();
  });

  test("the light edges width is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "lineWidth").mockReturnValue(SIZE);

    expect(useLightMeshEdgesWidth().meshEdgesLightWidth(MESH)).toBe(SIZE);
  });

  test("the light points size is the one of the mesh's light actor", () => {
    vi.spyOn(useHybridViewerStore(), "pointSize").mockReturnValue(SIZE);

    expect(useLightMeshPointsSize().meshPointsLightSize(MESH)).toBe(SIZE);
  });

  test("the light mesh visibility is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshBase().meshLightVisibility(MESH)).toBe(false);
  });

  test("the light mesh color is the one of its light actor", () => {
    vi.spyOn(useHybridViewerStore(), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshBase().meshLightColor(MESH)).toStrictEqual(RED_RGB);
  });
});
