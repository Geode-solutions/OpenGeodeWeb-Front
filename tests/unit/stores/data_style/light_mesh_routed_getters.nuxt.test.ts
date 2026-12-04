import { beforeEach, describe, expect, test, vi } from "vitest";
import { RGB_MAX } from "@ogw_tests/unit/helpers/hybrid_parts";
import { setupActivePinia } from "@ogw_tests/utils";
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useDataStyleStore } from "@ogw_front/stores/data_style";
import { useHybridViewerStore } from "@ogw_front/stores/hybrid_viewer";
import { useLightMeshEdgesOpacity } from "@ogw_internal/stores/data_style/light/mesh/edges/opacity";
import { useLightMeshEdgesVisibility } from "@ogw_internal/stores/data_style/light/mesh/edges/visibility";
import { useLightMeshPointsColor } from "@ogw_internal/stores/data_style/light/mesh/points/color";
import { useLightMeshPointsOpacity } from "@ogw_internal/stores/data_style/light/mesh/points/opacity";
import { useLightMeshPointsVisibility } from "@ogw_internal/stores/data_style/light/mesh/points/visibility";

vi.setConfig({ testTimeout: 10_000 });

const RED_RGB = { red: RGB_MAX, green: 0, blue: 0 };
const OPACITY = 0.4;
// Each test styles its own data: the styles cache empties only once the database is observed cleared
const SURFACE_MESH = "surface-mesh";
const CURVE = "curve";
const POINT_SET = "point-set";

describe("light mesh getters routed by the main element", () => {
  setupActivePinia();

  beforeEach(async () => {
    await useDataStyleStore().clear();
  });

  test("a curve's light edges visibility is the one of its light actor", async () => {
    await useDataStyleState().mutateStyle(CURVE, { points: {}, edges: {} });
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshEdgesVisibility().lightMeshEdgesVisibility(CURVE)).toBe(false);
  });

  test("a surface's light edges visibility is the one of the edges drawn over it", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    vi.spyOn(useHybridViewerStore(), "edgesVisibility").mockReturnValue(true);

    expect(useLightMeshEdgesVisibility().lightMeshEdgesVisibility(SURFACE_MESH)).toBe(true);
  });

  test("a curve's light edges opacity is the one of its light actor", async () => {
    await useDataStyleState().mutateStyle(CURVE, { points: {}, edges: {} });
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshEdgesOpacity().lightMeshEdgesOpacity(CURVE)).toBe(OPACITY);
  });

  test("a surface's edges have no light opacity: the light view draws them opaque", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshEdgesOpacity().lightMeshEdgesOpacity(SURFACE_MESH)).toBeUndefined();
  });

  test("a point set's light points color is the one of its light actor", async () => {
    await useDataStyleState().mutateStyle(POINT_SET, { points: {} });
    vi.spyOn(useHybridViewerStore(), "meshColor").mockReturnValue(RED_RGB);

    expect(useLightMeshPointsColor().lightMeshPointsColor(POINT_SET)).toStrictEqual(RED_RGB);
  });

  test("a surface's light points color is the one of the points drawn over it", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    vi.spyOn(useHybridViewerStore(), "pointsColor").mockReturnValue(RED_RGB);

    expect(useLightMeshPointsColor().lightMeshPointsColor(SURFACE_MESH)).toStrictEqual(RED_RGB);
  });

  test("a point set's light points opacity is the one of its light actor", async () => {
    await useDataStyleState().mutateStyle(POINT_SET, { points: {} });
    vi.spyOn(useHybridViewerStore(), "opacity").mockReturnValue(OPACITY);

    expect(useLightMeshPointsOpacity().lightMeshPointsOpacity(POINT_SET)).toBe(OPACITY);
  });

  test("a surface's light points opacity is the one of the points drawn over it", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    vi.spyOn(useHybridViewerStore(), "pointsOpacity").mockReturnValue(OPACITY);

    expect(useLightMeshPointsOpacity().lightMeshPointsOpacity(SURFACE_MESH)).toBe(OPACITY);
  });

  test("a point set's light points visibility is the one of its light actor", async () => {
    await useDataStyleState().mutateStyle(POINT_SET, { points: {} });
    vi.spyOn(useHybridViewerStore(), "visibility").mockReturnValue(false);

    expect(useLightMeshPointsVisibility().lightMeshPointsVisibility(POINT_SET)).toBe(false);
  });

  test("a surface's light points visibility is the one of the points drawn over it", async () => {
    await useDataStyleState().mutateStyle(SURFACE_MESH, { points: {}, edges: {}, polygons: {} });
    vi.spyOn(useHybridViewerStore(), "pointsVisibility").mockReturnValue(false);

    expect(useLightMeshPointsVisibility().lightMeshPointsVisibility(SURFACE_MESH)).toBe(false);
  });
});
