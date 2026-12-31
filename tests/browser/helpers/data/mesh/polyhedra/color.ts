import type { Locator, Page } from "@playwright/test";
import { meshViewerObjectType, polyhedraFeatureName } from "#browser_helpers/constants";
import {
  setFeatureColorBlack,
  setFeatureColorInput,
  setFeatureColoringStyle,
  setFeatureCopyColor,
  setFeatureOpacity,
  setFeaturePasteColorInput,
} from "#browser_helpers/data/helpers/color";

async function setMeshPolyhedraOpacity(window: Page, percent: number): Promise<void> {
  await setFeatureOpacity(window, meshViewerObjectType, polyhedraFeatureName, percent);
}

async function setMeshPolyhedraColorBlack(window: Page): Promise<void> {
  await setFeatureColorBlack(window, meshViewerObjectType, polyhedraFeatureName);
}

async function copyMeshPolyhedraColor(window: Page): Promise<void> {
  await setFeatureCopyColor(window, meshViewerObjectType, polyhedraFeatureName);
}

async function setMeshPolyhedraColorInput(window: Page, colorText: string): Promise<void> {
  await setFeatureColorInput(window, meshViewerObjectType, polyhedraFeatureName, colorText);
}

async function pasteMeshPolyhedraColorInput(
  window: Page,
  container: Page | Locator = window,
): Promise<void> {
  await setFeaturePasteColorInput(window, meshViewerObjectType, polyhedraFeatureName, container);
}

async function setMeshPolyhedraColoringStyle(window: Page, style: string): Promise<void> {
  await setFeatureColoringStyle(window, meshViewerObjectType, polyhedraFeatureName, style);
}

export {
  copyMeshPolyhedraColor,
  pasteMeshPolyhedraColorInput,
  setMeshPolyhedraColorBlack,
  setMeshPolyhedraColorInput,
  setMeshPolyhedraColoringStyle,
  setMeshPolyhedraOpacity,
};
