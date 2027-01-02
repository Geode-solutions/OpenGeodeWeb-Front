import type { DisplayText } from "@ogw_front/types/ui";

// A country, by its ISO 3166-1 alpha-2 code
type CountryCode = string;

// The names of the countries in the language of the user
function useCountryNames(): { countryName: (country: CountryCode) => DisplayText } {
  const { $i18n } = useNuxtApp();
  const names = computed(() => new Intl.DisplayNames([$i18n.locale.value], { type: "region" }));

  function countryName(country: CountryCode): DisplayText {
    return names.value.of(country) ?? country;
  }

  return { countryName };
}

export type { CountryCode };
export { useCountryNames };
