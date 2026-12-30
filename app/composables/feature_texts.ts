import type { Feature, FeatureText } from "@ogw_front/types/features";
import type { LocaleCode } from "@ogw_shared/languages";

interface FeatureTexts {
  // In the language of the interface unless a locale is given
  featureText: (feature: Feature, locale?: LocaleCode) => FeatureText;
  // The other languages are only loaded on demand: a search looks for the words of all of them
  loadEveryLanguage: () => Promise<void>;
}

// The texts an extension gives: only one of the two sentences is enough
function ownText({ id, text, translations }: Feature, locale: LocaleCode): FeatureText {
  const given = { ...text, ...translations?.[locale] };
  const { name = id, keywords = [] } = given;
  return {
    name,
    keywords,
    summary: given.summary ?? given.description ?? "",
    description: given.description ?? given.summary ?? "",
  };
}

function useFeatureTexts(): FeatureTexts {
  const { $i18n } = useNuxtApp();

  function featureText(feature: Feature, locale: LocaleCode = $i18n.locale.value): FeatureText {
    if (feature.text) {
      return ownText(feature, locale);
    }
    function translated(field: keyof FeatureText): string {
      return $i18n.t(`features.${feature.id}.${field}`, {}, { locale });
    }
    return {
      name: translated("name"),
      summary: translated("summary"),
      description: translated("description"),
      keywords: translated("keywords")
        .split(",")
        .map((word) => word.trim()),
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
