import type { Feature } from "@ogw_front/types/features";
import type { Url } from "@ogw_front/types/files";
import { useTheme } from "vuetify";

// The demo of a feature in the language and the theme of the interface. None for a feature without demo
function useFeatureVideo(): (feature: Feature | undefined) => Url | undefined {
  const theme = useTheme();
  const { $i18n } = useNuxtApp();

  return (feature) => {
    const videos = feature?.videos?.[$i18n.locale.value];
    return videos?.[theme.global.current.value.dark ? "dark" : "light"];
  };
}

export { useFeatureVideo };
