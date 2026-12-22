import { en as english, fr as french } from "vuetify/locale";

const ENGLISH = "en";
const FRENCH = "fr";

// Nuxt i18n requires the config as the default export of this file
// oxlint-disable-next-line import/no-default-export
export default defineI18nConfig(() => ({
  // A text that is not translated yet is shown in English
  fallbackLocale: ENGLISH,
  // With i18n, Vuetify takes the labels of its own components from here
  messages: { [ENGLISH]: { $vuetify: english }, [FRENCH]: { $vuetify: french } },
}));
