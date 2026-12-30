import {
  meshViewerObjectType,
  pointsFeatureName,
  vertexAttributeType,
} from "#browser_helpers/constants";
import {
  setFeatureAttribute,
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

async function setMeshPointsVertexAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    pointsFeatureName,
    vertexAttributeType,
    attributeName,
    options,
  );
}

async function openMeshPointsMenu(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${pointsFeatureName}Menu`;
  await openStyleMenu(window, menuTestId);
}

async function setMeshPointsNoDataColor(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${pointsFeatureName}Menu`;
  await setFeatureNoDataColor(window, menuTestId);
}

export { openMeshPointsMenu, setMeshPointsNoDataColor, setMeshPointsVertexAttribute };
