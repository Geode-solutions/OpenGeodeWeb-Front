// The languages of the interface, each with its texts in i18n/locales/<code>.json. Every other place takes them from here
const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
] as const;

type LocaleCode = (typeof LANGUAGES)[number]["code"];

// Shown when a text is not translated
const DEFAULT_LANGUAGE = "en" satisfies LocaleCode;
type TranslationCode = Exclude<LocaleCode, typeof DEFAULT_LANGUAGE>;

const LANGUAGE_CODES = LANGUAGES.map(({ code }) => code);

export { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_CODES };
export type { LocaleCode, TranslationCode };
