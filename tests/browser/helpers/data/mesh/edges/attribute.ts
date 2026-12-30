import {
  edgeAttributeType,
  edgesFeatureName,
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

async function setMeshEdgesVertexAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    edgesFeatureName,
    vertexAttributeType,
    attributeName,
    options,
  );
}

async function setMeshEdgesEdgeAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    edgesFeatureName,
    edgeAttributeType,
    attributeName,
    options,
  );
}

async function setMeshEdgesItem(window: Page, item: number): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${edgesFeatureName}Menu`;
  await setFeatureItem(window, menuTestId, item);
}

async function setMeshEdgesColorMap(window: Page, colorMap: string): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${edgesFeatureName}Menu`;
  await setFeatureColorMap(window, menuTestId, colorMap);
}

async function openMeshEdgesMenu(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${edgesFeatureName}Menu`;
  await openStyleMenu(window, menuTestId);
}

async function setMeshEdgesNoDataColor(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${edgesFeatureName}Menu`;
  await setFeatureNoDataColor(window, menuTestId);
}

export {
  openMeshEdgesMenu,
  setMeshEdgesColorMap,
  setMeshEdgesEdgeAttribute,
  setMeshEdgesItem,
  setMeshEdgesNoDataColor,
  setMeshEdgesVertexAttribute,
};
