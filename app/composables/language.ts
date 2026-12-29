import { DEFAULT_LANGUAGE, LANGUAGE_CODES, type LocaleCode } from "@ogw_shared/languages";
import { defineUserSetting, useUserSetting } from "@ogw_front/composables/user_setting";
import type { Label } from "@ogw_front/types/ui";
import { z } from "zod";

const languageSetting = defineUserSetting<LocaleCode>({
  key: "language",
  schema: z.enum(LANGUAGE_CODES),
  fallback: DEFAULT_LANGUAGE,
});

interface Language {
  code: LocaleCode;
  name: Label;
}

interface LanguageApi {
  // The one the interface is shown in
  language: ComputedRef<LocaleCode>;
  languages: ComputedRef<Language[]>;
  setLanguage: (code: LocaleCode) => Promise<void>;
  applyStoredLanguage: () => Promise<void>;
}

// The language of the interface, remembered between launches
function useLanguage(): LanguageApi {
  const { $i18n } = useNuxtApp();
  const stored = useUserSetting(languageSetting);
  const language = computed<LocaleCode>(() => $i18n.locale.value);
  const languages = computed(() =>
    $i18n.locales.value.map(({ code, name }) => ({ code, name: name ?? code })),
  );

  async function show(code: LocaleCode): Promise<void> {
    await $i18n.setLocale(code);
    document.documentElement.lang = code;
  }

  async function setLanguage(code: LocaleCode): Promise<void> {
    stored.value = code;
    await show(code);
  }

  async function applyStoredLanguage(): Promise<void> {
    await show(stored.value);
  }

  return { language, languages, setLanguage, applyStoredLanguage };
}

export { useLanguage };
export type { Language };
