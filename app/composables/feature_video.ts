import type { Feature } from "@ogw_front/types/features";
import type { Url } from "@ogw_front/types/files";
import { useTheme } from "vuetify";

// The demo of a feature in the language of the interface, and in its theme when it is recorded in both. None for a feature
// Without demo
function useFeatureVideo(): (feature: Feature | undefined) => Url | undefined {
  const theme = useTheme();
  const { $i18n } = useNuxtApp();

  return (feature) => {
    const { light, dark } = feature?.videos?.[$i18n.locale.value] ?? {};
    return theme.global.current.value.dark ? (dark ?? light) : (light ?? dark);
  };
}

export { useFeatureVideo };
