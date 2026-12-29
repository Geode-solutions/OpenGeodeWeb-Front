import { beforeEach, describe, expect, test, vi } from "vitest";
import type { CameraOptionAction } from "@ogw_front/composables/view_toolbar_tool_options";
import { FEATURES } from "#build/features";
import { LANGUAGE_CODES } from "@ogw_shared/languages";
import { featureGroup } from "@ogw_front/utils/feature_ids";
import { mount } from "@ogw_tests/unit/helpers/composable_mount";
import { setupActivePinia } from "@ogw_tests/utils";
import { useFeatureTexts } from "@ogw_front/composables/feature_texts";
import { useLanguage } from "@ogw_front/composables/language";
import { useViewToolbarOptions } from "@ogw_front/composables/view_toolbar_options";
import { useViewToolbarTools } from "@ogw_front/composables/view_toolbar_tools";

vi.setConfig({ testTimeout: 10_000 });

const VIEWER_ID = "main";
function buttonsOf(options: CameraOptionAction[]): CameraOptionAction[] {
  return options.flatMap((option) => option.menu ?? [option]);
}

const TOOLBAR_GROUPS = new Set(["viewerTools", "highlight"]);
const toolbarIds = FEATURES.map(({ id }) => id).filter((id) =>
  TOOLBAR_GROUPS.has(featureGroup(id)),
);

describe("view toolbar features", () => {
  beforeEach(async () => {
    localStorage.clear();
    setupActivePinia();
    await useLanguage().setLanguage("en");
  });

  test("every button of the toolbar is a feature of the app", () => {
    const { result, stop } = mount(() =>
      useViewToolbarOptions(VIEWER_ID, useViewToolbarTools(VIEWER_ID)),
    );

    expect(new Set(buttonsOf(result.value).map(({ feature }) => feature))).toStrictEqual(
      new Set(toolbarIds),
    );

    stop();
  });

  test("the button of an open tool is pressed", () => {
    const { result, stop } = mount(() => {
      const tools = useViewToolbarTools(VIEWER_ID);
      return { tools, options: useViewToolbarOptions(VIEWER_ID, tools) };
    });
    const { tools, options } = result;
    function pressed(): (string | undefined)[] {
      return buttonsOf(options.value)
        .filter((option) => option.pressed === true)
        .map(({ feature }) => feature);
    }

    expect(pressed()).toStrictEqual([]);

    tools.toggleTool(tools.showRuler);

    expect(pressed()).toStrictEqual(["viewerTools.ruler"]);

    stop();
  });

  test("a button that opens a menu names the group of its features", () => {
    const { result, stop } = mount(() =>
      useViewToolbarOptions(VIEWER_ID, useViewToolbarTools(VIEWER_ID)),
    );

    for (const { menu, opens, title } of result.value.filter((option) => option.menu)) {
      const groups = new Set(menu?.map(({ feature = "" }) => featureGroup(feature)));

      expect([...groups]).toStrictEqual([opens]);
      expect(title).not.toContain("viewToolbar.");
    }

    stop();
  });

  test.each(LANGUAGE_CODES)("every feature has its texts in %s", async (locale) => {
    const { featureText, loadEveryLanguage } = useFeatureTexts();
    await loadEveryLanguage();

    for (const feature of FEATURES) {
      const { name, summary, description, keywords } = featureText(feature, locale);

      expect([name, summary, description].join(" ")).not.toContain("features.");
      expect(description).not.toBe(summary);
      expect(keywords.length).toBeGreaterThan(1);
    }
  });

  test("the language of the interface is remembered", async () => {
    const { setLanguage, applyStoredLanguage, language } = useLanguage();
    const { featureText } = useFeatureTexts();
    await setLanguage("fr");

    expect(featureText({ id: "viewerTools.clippingPlanes" }).name).toBe("Plans de coupe");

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
      summary: "Draws a fault.",
      description: "Draws a fault.",
      keywords: [],
    });
  });
});
