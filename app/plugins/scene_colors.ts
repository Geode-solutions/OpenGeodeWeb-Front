import { setHighlightColors } from "@ogw_front/utils/highlight_colors";
import { setSceneColors } from "@ogw_front/utils/default_styles";

// Hands `ogwFront.sceneColors` (app.config.ts) to the default scene style, before any data style store is created,
// And `ogwFront.highlightColors` to the viewer reset
export default defineNuxtPlugin({
  name: "ogw-scene-colors",
  enforce: "pre",
  setup() {
    setSceneColors(useAppConfig().ogwFront?.sceneColors ?? {});
    setHighlightColors(useAppConfig().ogwFront?.highlightColors);
  },
});
