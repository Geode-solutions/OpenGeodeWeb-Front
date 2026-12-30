import {
  meshViewerObjectType,
  polyhedraFeatureName,
  polyhedronAttributeType,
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

async function setMeshPolyhedraVertexAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    polyhedraFeatureName,
    vertexAttributeType,
    attributeName,
    options,
  );
}

async function setMeshPolyhedraPolyhedronAttribute(
  window: Page,
  attributeName: string,
  options: AttributeOptions = {},
): Promise<void> {
  await setFeatureAttribute(
    window,
    meshViewerObjectType,
    polyhedraFeatureName,
    polyhedronAttributeType,
    attributeName,
    options,
  );
}

async function setMeshPolyhedraItem(window: Page, item: number): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polyhedraFeatureName}Menu`;
  await setFeatureItem(window, menuTestId, item);
}

async function setMeshPolyhedraColorMap(window: Page, colorMap: string): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polyhedraFeatureName}Menu`;
  await setFeatureColorMap(window, menuTestId, colorMap);
}

async function openMeshPolyhedraMenu(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polyhedraFeatureName}Menu`;
  await openStyleMenu(window, menuTestId);
}

async function setMeshPolyhedraNoDataColor(window: Page): Promise<void> {
  const menuTestId = `${meshViewerObjectType}${polyhedraFeatureName}Menu`;
  await setFeatureNoDataColor(window, menuTestId);
}

export {
  openMeshPolyhedraMenu,
  setMeshPolyhedraColorMap,
  setMeshPolyhedraItem,
  setMeshPolyhedraNoDataColor,
  setMeshPolyhedraPolyhedronAttribute,
  setMeshPolyhedraVertexAttribute,
};
