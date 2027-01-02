import type {
  MenuItems,
  MenuObjectType,
  MenuViewerObjectType,
  MenusByObjectType,
} from "./types.js";
import { modelComponentMenus, modelComponentTypeMenus, modelMenus } from "./model.js";
import { basemapMenus } from "./basemap.js";
import { edgedCurveMenus } from "./mesh/edged_curve.js";
import { gridMenus } from "./mesh/grid.js";
import { imageMenus } from "./image.js";
import { pointSetMenus } from "./mesh/point_set.js";
import { solidMenus } from "./mesh/solid.js";
import { surfaceMenus } from "./mesh/surface.js";
import { topographyMenus } from "./topography.js";
import { viewerMenus } from "./viewer.js";

const menusData: Partial<Record<MenuViewerObjectType, MenusByObjectType>> = {
  image: imageMenus,
  mesh: {
    ...edgedCurveMenus,
    ...gridMenus,
    ...pointSetMenus,
    ...solidMenus,
    ...surfaceMenus,
  },
  model: modelMenus,
  model_component_type: modelComponentTypeMenus,
  model_component: modelComponentMenus,
  basemap: basemapMenus,
  topography: topographyMenus,
  scene: viewerMenus,
};

// The menu items of an entry, chosen by its viewer object type and object type. Kept out of the menu store:
// The items are components, which read the menu store
function getMenuItems(
  viewerObjectType: MenuViewerObjectType | undefined,
  geodeObjectType: MenuObjectType | undefined,
): MenuItems {
  if (viewerObjectType === undefined || geodeObjectType === undefined) {
    return [];
  }
  return menusData[viewerObjectType]?.[geodeObjectType] ?? [];
}

export { getMenuItems };
export { isModelComponentMenuType } from "./model.js";
export type { MenuItems } from "./types.js";
