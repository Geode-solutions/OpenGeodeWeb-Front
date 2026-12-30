import type { Locator, Page } from "@playwright/test";
import { cellsFeatureName, meshViewerObjectType } from "#browser_helpers/constants";
import {
  setFeatureColorInput,
  setFeatureColoringStyle,
  setFeatureCopyColor,
  setFeatureOpacity,
  setFeaturePasteColorInput,
} from "#browser_helpers/data/helpers/color";

async function setMeshCellsOpacity(window: Page, percent: number): Promise<void> {
  await setFeatureOpacity(window, meshViewerObjectType, cellsFeatureName, percent);
}

async function copyMeshCellsColor(window: Page): Promise<void> {
  await setFeatureCopyColor(window, meshViewerObjectType, cellsFeatureName);
}

async function setMeshCellsColorInput(window: Page, colorText: string): Promise<void> {
  await setFeatureColorInput(window, meshViewerObjectType, cellsFeatureName, colorText);
}

async function pasteMeshCellsColorInput(
  window: Page,
  container: Page | Locator = window,
): Promise<void> {
  await setFeaturePasteColorInput(window, meshViewerObjectType, cellsFeatureName, container);
}

async function setMeshCellsColoringStyle(window: Page, style: string): Promise<void> {
  await setFeatureColoringStyle(window, meshViewerObjectType, cellsFeatureName, style);
}

export {
  copyMeshCellsColor,
  pasteMeshCellsColorInput,
  setMeshCellsColorInput,
  setMeshCellsColoringStyle,
  setMeshCellsOpacity,
};
