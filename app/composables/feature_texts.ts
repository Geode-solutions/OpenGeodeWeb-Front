import type { Feature, FeatureText, LocaleCode } from "@ogw_front/types/features";

interface FeatureTexts {
  // In the language of the interface unless a locale is given
  featureText: (feature: Feature, locale?: LocaleCode) => FeatureText;
  // The other languages are only loaded on demand: a search looks for the words of all of them
  loadEveryLanguage: () => Promise<void>;
}

function useFeatureTexts(): FeatureTexts {
  const { $i18n } = useNuxtApp();

  function featureText(feature: Feature, locale: LocaleCode = $i18n.locale.value): FeatureText {
    if (feature.text) {
      return {
        name: feature.id,
        description: "",
        keywords: [],
        ...feature.text,
        ...feature.translations?.[locale],
      };
    }
    const [name, description, keywords] = ["name", "description", "keywords"].map((field) =>
      $i18n.t(`features.${feature.id}.${field}`, {}, { locale }),
    );
    return {
      name: name ?? "",
      description: description ?? "",
      keywords: (keywords ?? "").split(",").map((word) => word.trim()),
    };
  }

  async function loadEveryLanguage(): Promise<void> {
    await Promise.all(
      $i18n.locales.value.map(async ({ code }) => {
        await $i18n.loadLocaleMessages(code);
      }),
    );
  }

  return { featureText, loadEveryLanguage };
}

export { useFeatureTexts };
