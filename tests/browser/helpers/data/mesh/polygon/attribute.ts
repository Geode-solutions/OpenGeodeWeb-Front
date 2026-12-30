import {
  meshViewerObjectType,
  polygonAttributeType,
  polygonsFeatureName,
  vertexAttributeType,
} from "#browser_helpers/constants";
import {
  setFeatureAttribute,
  setFeatureColorMap,
  setFeatureItem,
  setFeatureNoDataColor,
  setFeatureTimeStep,
} from "#browser_helpers/data/helpers/attribute";
import type { Page } from "@playwright/test";
import { openStyleMenu } from "#browser_helpers/viewer_interaction";

interface AttributeOptions {
  item?: number;
  colorMap?: string;
  min?: number | string;
  max?: number | string;
}

async function setMeshPolygonsVertexAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    polygonsFeatureName,
    vertexAttributeType,
    attributeName,
    options,
  );
}

async function setMeshPolygonsPolygonAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    polygonsFeatureName,
    polygonAttributeType,
    attributeName,
    options,
  );
}

async function setMeshPolygonsItem(window: Page, item: number): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polygonsFeatureName}Menu`;
  await setFeatureItem(window, menuTestId, item);
}

async function setMeshPolygonsTimeStep(window: Page, timeStep: number): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polygonsFeatureName}Menu`;
  await setFeatureTimeStep(window, menuTestId, timeStep);
}

async function setMeshPolygonsColorMap(window: Page, colorMap: string): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polygonsFeatureName}Menu`;
  await setFeatureColorMap(window, menuTestId, colorMap);
}

async function openMeshPolygonsMenu(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polygonsFeatureName}Menu`;
  await openStyleMenu(window, menuTestId);
}

async function setMeshPolygonsNoDataColor(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polygonsFeatureName}Menu`;
  await setFeatureNoDataColor(window, menuTestId);
}

export {
  openMeshPolygonsMenu,
  setMeshPolygonsColorMap,
  setMeshPolygonsItem,
  setMeshPolygonsNoDataColor,
  setMeshPolygonsPolygonAttribute,
  setMeshPolygonsTimeStep,
  setMeshPolygonsVertexAttribute,
};
