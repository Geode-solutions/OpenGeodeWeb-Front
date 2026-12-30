// Third party imports
import { brepGeodeObjectType, polygonalSurfaceGeodeObjectType } from "#browser_helpers/constants";
import { closeAllMenus, moveMouseOutOfTheWay } from "#browser_helpers/app_interaction";
import {
  closeModelComponentsTree,
  expandMeshComponentType,
  getModelComponentsObjectTree,
  openModelComponentTypeContextMenu,
  openModelComponentsTree,
} from "#browser_helpers/object_trees/model_components_object_tree";
import {
  closeObjectsTree,
  expandMainObjectTree,
  getMainObjectTree,
  openObjectsTree,
} from "#browser_helpers/object_trees/main_object_tree";
import { expectStoredTimeStep, setFeatureTimeStep } from "#browser_helpers/data/helpers/attribute";
import { getQuickColormapPicker, viewerQuickColormap } from "#browser_helpers/viewer_interaction";
import {
  removeThresholdFilter,
  selectThresholdSurfacePolygon,
  setThresholdFilterOpen,
  setThresholdMinimum,
} from "#browser_helpers/camera_interaction";
import {
  setMeshPolygonsTimeStep,
  setMeshPolygonsVertexAttribute,
  setModelEdgesEdgeAttribute,
  setModelPolygonsPolygonAttribute,
  setModelTimeStep,
} from "#browser_helpers/data/index";
import { hideObjectInTree } from "#browser_helpers/object_trees/common";
import { setContrastedBackground } from "#browser_helpers/scene_interaction";

import type { SuiteRuntime } from "#browser_helpers/suite_runtime";

// Constants
const inputFilename = "time_series.og_psf3d";
const meshDataName = "time_series";
const brepFilename = "model_time_series.og_brep";
const modelDataName = "model_time_series";
const timeSeriesName = "temperature";
const middleTimeStep = 1;
const lastTimeStep = 2;
const surfacesLastTimeStep = 2;
const linesTimeStep = 3;
const surfacesFirstTimeStep = 0;
// Surfaces values are 10 * time step + element index % 10: only part of the last step passes
const thresholdMinimum = 25;

// Shared with the apps built on this layer: each one runs it with its own test fixture and data loader
function registerTests({ test, loadTestDatas }: SuiteRuntime): void {
  test.describe.configure({ mode: "serial" });

  test("load", async ({ window }) => {
    await loadTestDatas(window, [inputFilename]);
    await setContrastedBackground(window);
    await expandMainObjectTree(window);
  });

  test("time series vertex attribute", async ({ window }) => {
    await setMeshPolygonsVertexAttribute(window, timeSeriesName);
  });

  test("time series last time step", async ({ window }) => {
    await setMeshPolygonsTimeStep(window, lastTimeStep);
  });

  test("time series middle time step", async ({ window }) => {
    await setMeshPolygonsTimeStep(window, middleTimeStep);
  });

  test("time series color bar time step", async ({ window }) => {
    await closeAllMenus(window);
    await closeObjectsTree(window);
    await viewerQuickColormap(window);
    await setFeatureTimeStep(window, getQuickColormapPicker(window), lastTimeStep);
  });

  test("model load brep and open model components", async ({ window }) => {
    await closeAllMenus(window);
    await openObjectsTree(window);
    await expandMainObjectTree(window);
    await hideObjectInTree(
      window,
      polygonalSurfaceGeodeObjectType,
      meshDataName,
      getMainObjectTree(window),
    );
    await loadTestDatas(window, [brepFilename]);
    await expandMainObjectTree(window);
    await openModelComponentsTree(window, brepGeodeObjectType, modelDataName);
    await hideObjectInTree(window, "Blocks", undefined, getModelComponentsObjectTree(window));
    await moveMouseOutOfTheWay(window);
  });

  test("model surfaces polygon time series", async ({ window }) => {
    await expandMeshComponentType(window, "Surfaces");
    await openModelComponentTypeContextMenu(window, "Surfaces");
    await setModelPolygonsPolygonAttribute(window, timeSeriesName);
  });

  test("model surfaces last time step", async ({ window }) => {
    await setModelTimeStep(window, surfacesLastTimeStep);
  });

  test("model lines edge time series starts at first time step", async ({ window }) => {
    await expandMeshComponentType(window, "Lines");
    await openModelComponentTypeContextMenu(window, "Lines");
    await setModelEdgesEdgeAttribute(window, timeSeriesName);
  });

  test("model lines time step", async ({ window }) => {
    await setModelTimeStep(window, linesTimeStep);
    // The lines are too thin for the screenshot to tell
    await expectStoredTimeStep(window, "modelStyleMenu", linesTimeStep);
  });

  test("model surfaces keep their time step", async ({ window }) => {
    await openModelComponentTypeContextMenu(window, "Surfaces");
    await moveMouseOutOfTheWay(window);
  });

  test("model threshold surfaces time series", async ({ window }) => {
    await closeAllMenus(window);
    await setThresholdFilterOpen(window, true);
    await selectThresholdSurfacePolygon(window, modelDataName, timeSeriesName);
    await setThresholdMinimum(window, thresholdMinimum);
    await moveMouseOutOfTheWay(window);
  });

  test("model threshold follows the time step", async ({ window }) => {
    await openModelComponentTypeContextMenu(window, "Surfaces");
    await setModelTimeStep(window, surfacesFirstTimeStep);
  });

  test("model threshold remove", async ({ window }) => {
    await closeAllMenus(window);
    await setThresholdFilterOpen(window, true);
    await removeThresholdFilter(window);
    await closeAllMenus(window);
    await moveMouseOutOfTheWay(window);
  });

  // The object trees cover the color bars: close them to click on the model one
  test("model color bar time step", async ({ window }) => {
    await closeAllMenus(window);
    await closeModelComponentsTree(window, brepGeodeObjectType, modelDataName);
    await closeObjectsTree(window);
    await viewerQuickColormap(window);
    await setFeatureTimeStep(window, getQuickColormapPicker(window), middleTimeStep);
  });
}

export { registerTests };
