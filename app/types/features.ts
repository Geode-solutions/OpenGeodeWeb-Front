import type { Description, IconName, Title } from "@ogw_front/types/ui";
import type { Url } from "@ogw_front/types/files";

// The stable name of a feature, such as "clippingPlanes"
type FeatureId = string;

// A version of the app, such as "4.6.0"
type AppVersion = string;

// A language of the interface, such as "fr"
type LocaleCode = "en" | "fr";

interface FeatureText {
  name: Title;
  description: Description;
  // Everyday words that find the feature in a search
  keywords: string[];
}

type FeatureTranslations = Partial<Record<LocaleCode, Partial<FeatureText>>>;

interface Feature {
  id: FeatureId;
  icon?: IconName;
  // The feature whose button opens the panel this one is in
  parent?: FeatureId;
  // The version of the app that introduced it
  since?: AppVersion;
  // New whatever the version of the app: a tool of an extension
  isNew?: boolean;
  // Its demo, one file per theme
  video?: { light: Url; dark: Url };
  // The texts of a feature that has none in the locale files: a tool of an extension
  text?: Partial<FeatureText>;
  translations?: FeatureTranslations;
}

export type { AppVersion, Feature, FeatureId, FeatureText, FeatureTranslations, LocaleCode };
