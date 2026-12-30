// Node imports

// Third party imports

// Local imports
import {
  EDGES_COLOR,
  FILL_COLOR,
  POINTS_COLOR,
  POLYGONS_COLOR,
  defaultDataName,
  tetrahedralSolidGeodeObjectType,
} from "#browser_helpers/constants";
import {
  expandMainObjectTree,
  highlightData,
} from "#browser_helpers/object_trees/main_object_tree";
import {
  expectInfoCard,
  setInfoCardVisibility,
  viewerContextMenu,
} from "#browser_helpers/viewer_interaction";
import {
  openMeshPolyhedraMenu,
  setMeshEdgesColorInput,
  setMeshEdgesVisibility,
  setMeshEdgesWidth,
  setMeshPointsColorInput,
  setMeshPointsSize,
  setMeshPointsVisibility,
  setMeshPolygonsColorInput,
  setMeshPolygonsVisibility,
  setMeshPolyhedraColorInput,
  setMeshPolyhedraColorMap,
  setMeshPolyhedraItem,
  setMeshPolyhedraNoDataColor,
  setMeshPolyhedraOpacity,
  setMeshPolyhedraPolyhedronAttribute,
  setMeshPolyhedraVertexAttribute,
  setMeshPolyhedraVisibility,
} from "#browser_helpers/data/index";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import { LIGHT_TAG } from "#browser_helpers/light_view";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "test.og_tso3d";
const polyhedronAttributeName = "test_polyhedron";
const vertexAttributeName = "test_vertex";
const vertexAttributeName2 = "test_vertex2";
const colorMapName = "vikO";
const polyhedraOpacity = 20;
const pointsSize = 15;
const edgesWidth = 5;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await setContrastedBackground(window);
    await expandMainObjectTree(window);
  });

  test("highlight", async ({ window, screenshotMask }) => {
    await highlightData(window, tetrahedralSolidGeodeObjectType, defaultDataName);
    screenshotMask.locators = [window.getByTestId("tooltipIdValue")];
  });

  test("viewer context menu", async ({ window }) => {
    const x = 549;
    const y = 360;
    await viewerContextMenu(window, x, y);
  });

  test("info card", async ({ window }) => {
    await setInfoCardVisibility(window, true);
    await expectInfoCard(window, defaultDataName, tetrahedralSolidGeodeObjectType);
  });

  test("points visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setInfoCardVisibility(window, false);
    await setMeshPointsVisibility(window, true);
  });

  test("polyhedron attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsVisibility(window, false);
    await setMeshPolyhedraPolyhedronAttribute(window, polyhedronAttributeName);
  });

  test("polyhedron attribute change colormap", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraColorMap(window, colorMapName);
  });

  test("polyhedron attribute reopen menu", async ({ window }) => {
    await openMeshPolyhedraMenu(window);
  });

  test("vertex attribute", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraVertexAttribute(window, vertexAttributeName, {
      item: 2,
      colorMap: colorMapName,
    });
  });

  test("vertex attribute unmapped elements color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraNoDataColor(window);
  });

  test("vertex attribute change item to 1", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraItem(window, 0);
  });

  test("vertex attribute change item to 2", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraItem(window, 1);
  });

  test("vertex attribute change attribute name", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraVertexAttribute(window, vertexAttributeName2);
  });

  test(
    "vertex attribute switch back to first attribute",
    { tag: LIGHT_TAG },
    async ({ window }) => {
      await setMeshPolyhedraVertexAttribute(window, vertexAttributeName);
    },
  );

  test("vertex attribute reopen menu", async ({ window }) => {
    await openMeshPolyhedraMenu(window);
  });

  test("polyhedra color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraColorInput(window, FILL_COLOR);
  });

  test("points color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsColorInput(window, POINTS_COLOR);
  });

  test("edges color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesColorInput(window, EDGES_COLOR);
  });

  test("polygons color", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsColorInput(window, POLYGONS_COLOR);
  });

  test("polyhedra opacity", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolyhedraOpacity(window, polyhedraOpacity);
  });

  test("points size", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPointsSize(window, pointsSize);
  });

  test("edges width", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesWidth(window, edgesWidth);
  });

  test("edges visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, false);
  });

  test("polygons visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshEdgesVisibility(window, true);
    await setMeshPolygonsVisibility(window, false);
  });

  test("polyhedra visibility", { tag: LIGHT_TAG }, async ({ window }) => {
    await setMeshPolygonsVisibility(window, true);
    await setMeshPolyhedraVisibility(window, false);
  });
}

export { registerTests };
