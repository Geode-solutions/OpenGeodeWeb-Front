import { beforeEach, describe, expect, test, vi } from "vitest";
import { VIEW_TOOLBAR_FEATURES } from "@ogw_front/utils/view_toolbar_features";
import { mount } from "@ogw_tests/unit/helpers/composable_mount";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useLanguage } from "@ogw_front/composables/language";
import { useViewToolbarOptions } from "@ogw_front/composables/view_toolbar_options";
import { useViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

vi.setConfig({ testTimeout: 10_000 });

const VIEWER_ID = "main";
const LOCALES = ["en", "fr"] as const;
const featureIds = VIEW_TOOLBAR_FEATURES.map(({ id }) => id);

describe("view toolbar features", () => {
  beforeEach(async () => {
    localStorage.clear();
    setupActivePinia();
    await useLanguage().setLanguage("en");
  });

  test("every button of the toolbar is a feature of the catalogue", () => {
    const { result, stop } = mount(() =>
      useViewToolbarOptions(VIEWER_ID, useViewToolbarTools(VIEWER_ID)),
    );

    expect(new Set(result.value.map(({ feature }) => feature))).toStrictEqual(new Set(featureIds));

    stop();
  });

  test.each(LOCALES)("every feature has its texts in %s", async (locale) => {
    const { featureText, loadEveryLanguage } = useFeatureTexts();
    await loadEveryLanguage();

    for (const feature of VIEW_TOOLBAR_FEATURES) {
      const { name, description, keywords } = featureText(feature, locale);

      expect(name).not.toContain("features.");
      expect(description).not.toContain("features.");
      expect(keywords.length).toBeGreaterThan(1);
    }
  });

  test("the language of the interface is remembered", async () => {
    const { setLanguage, applyStoredLanguage, language } = useLanguage();
    const { featureText } = useFeatureTexts();
    await setLanguage("fr");

    expect(featureText({ id: "clippingPlanes" }).name).toBe("Plans de coupe");

    await useNuxtApp().$i18n.setLocale("en");
    await applyStoredLanguage();

    expect(language.value).toBe("fr");
  });

  test("a missing translation falls back to English", async () => {
    const { $i18n } = useNuxtApp();
    await useLanguage().setLanguage("fr");
    $i18n.mergeLocaleMessage("en", { onlyEnglish: "Only English" });

    expect($i18n.t("onlyEnglish")).toBe("Only English");
  });

  test("the texts of an extension come from the extension", () => {
    const { featureText } = useFeatureTexts();
    const tool = {
      id: "tool",
      text: { name: "Fault", description: "Draws a fault." },
      // oxlint-disable-next-line id-length -- the code of the language
      translations: { fr: { name: "Faille" } },
    };

    expect(featureText(tool, "fr")).toStrictEqual({
      name: "Faille",
      description: "Draws a fault.",
      keywords: [],
    });
  });
});
