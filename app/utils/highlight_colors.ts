import type { ParamsOf } from "@ogw_shared/utils/types.js";
import type viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// The highlight colors an app gives the viewer: some components or a picked element, the picked cell outline,
// And each component type of a whole model highlighted
type HighlightColors = ParamsOf<
  typeof viewer_schemas.opengeodeweb_viewer.viewer.set_highlight_colors
>;

// `ogwFront.highlightColors` of the app (app.config.ts), handed over by plugins/scene_colors.ts
let appHighlightColors: HighlightColors | undefined = undefined;

function setHighlightColors(colors: HighlightColors | undefined): void {
  appHighlightColors = colors;
}

function getHighlightColors(): HighlightColors | undefined {
  return appHighlightColors;
}

export { getHighlightColors, setHighlightColors };
export type { HighlightColors };
