import {
  cellAttributeType,
  cellsFeatureName,
  meshViewerObjectType,
  vertexAttributeType,
} from "#browser_helpers/constants";
import {
  setFeatureAttribute,
  setFeatureColorMap,
  setFeatureItem,
  setFeatureNoDataColor,
} from "#browser_helpers/data/helpers/attribute";
import type { Page } from "@playwright/test";
import { openStyleMenu } from "#browser_helpers/viewer_interaction";

interface AttributeOptions {
  item?: number;
  colorMap?: string;
  min?: number | string;
  max?: number | string;
}

async function setMeshCellsVertexAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    cellsFeatureName,
    vertexAttributeType,
    attributeName,
    options,
  );
}

async function setMeshCellsCellAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    cellsFeatureName,
    cellAttributeType,
    attributeName,
    options,
  );
}

async function setMeshCellsItem(window: Page, item: number): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${cellsFeatureName}Menu`;
  await setFeatureItem(window, menuTestId, item);
}

async function setMeshCellsColorMap(window: Page, colorMap: string): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${cellsFeatureName}Menu`;
  await setFeatureColorMap(window, menuTestId, colorMap);
}

async function openMeshCellsMenu(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${cellsFeatureName}Menu`;
  await openStyleMenu(window, menuTestId);
}

async function setMeshCellsNoDataColor(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${cellsFeatureName}Menu`;
  await setFeatureNoDataColor(window, menuTestId);
}

export {
  openMeshCellsMenu,
  setMeshCellsCellAttribute,
  setMeshCellsColorMap,
  setMeshCellsItem,
  setMeshCellsNoDataColor,
  setMeshCellsVertexAttribute,
};
