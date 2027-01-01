import type { MenusByObjectType } from "./types.js";
import TopographyOpacityOptions from "@ogw_front/components/Viewer/Topography/OpacityOptions.vue";
import TopographyProvidersOptions from "@ogw_front/components/Viewer/Topography/ProvidersOptions.vue";
import TopographyResolutionOptions from "@ogw_front/components/Viewer/Topography/ResolutionOptions.vue";

const topographyMenus: MenusByObjectType = {
  Topography: [TopographyOpacityOptions, TopographyResolutionOptions, TopographyProvidersOptions],
};

export { topographyMenus };
