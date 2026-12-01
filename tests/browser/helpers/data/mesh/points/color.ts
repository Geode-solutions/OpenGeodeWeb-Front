import type { Locator, Page } from "@playwright/test";
import { meshViewerObjectType, pointsFeatureName } from "#browser_helpers/constants";
import {
  setFeatureColor,
  setFeatureColorInput,
  setFeatureColorWithSlider,
  setFeatureColoringStyle,
  setFeatureCopyColor,
  setFeatureOpacity,
  setFeaturePasteColorInput,
} from "#browser_helpers/data/helpers/color";
import { pickScreenColor } from "#browser_helpers/data/helpers/screen_color";

async function setMeshPointsOpacity(window: Page, percent: number): Promise<void> {
  await setFeatureOpacity(window, meshViewerObjectType, pointsFeatureName, percent);
}

async function setMeshPointsColor(window: Page): Promise<void> {
  await setFeatureColor(window, meshViewerObjectType, pointsFeatureName);
}

async function setMeshPointsColorWithSlider(window: Page): Promise<void> {
  await setFeatureColorWithSlider(window, meshViewerObjectType, pointsFeatureName);
}

async function copyMeshPointsColor(window: Page): Promise<void> {
  await setFeatureCopyColor(window, meshViewerObjectType, pointsFeatureName);
}

async function setMeshPointsColorInput(window: Page, colorText: string): Promise<void> {
  await setFeatureColorInput(window, meshViewerObjectType, pointsFeatureName, colorText);
}

async function pasteMeshPointsColorInput(
  window: Page,
  container: Page | Locator = window,
): Promise<void> {
  await setFeaturePasteColorInput(window, meshViewerObjectType, pointsFeatureName, container);
}

async function pickMeshPointsScreenColor(window: Page, sRGBHex: string): Promise<void> {
  await pickScreenColor(window, `${meshViewerObjectType}${pointsFeatureName}Menu`, sRGBHex);
}

async function setMeshPointsColoringStyle(window: Page, style: string): Promise<void> {
  await setFeatureColoringStyle(window, meshViewerObjectType, pointsFeatureName, style);
}

export {
  copyMeshPointsColor,
  pasteMeshPointsColorInput,
  pickMeshPointsScreenColor,
  setMeshPointsColor,
  setMeshPointsColorInput,
  setMeshPointsColorWithSlider,
  setMeshPointsColoringStyle,
  setMeshPointsOpacity,
};
