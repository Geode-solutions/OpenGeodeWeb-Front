import type { Description, IconName, Title } from "@ogw_front/types/ui";
import type { LocaleCode } from "@ogw_shared/languages";
import type { Url } from "@ogw_front/types/files";

// The stable name of a feature after the one of its group, such as "viewerTools.clippingPlanes"
type FeatureId = string;

// The features of the same place of the interface, such as "viewerTools": a toolbar, or what a button opens
type FeatureGroup = string;

// What a button is for: a feature, or the group of features it opens
type FeatureTarget = string;

// A demo of the interface, in the languages and themes it is recorded in
type FeatureVideos = Partial<Record<LocaleCode, { light?: Url; dark?: Url }>>;

interface FeatureText {
  name: Title;
  // What it does, in one sentence: its line in a search. Its tooltip only has the name
  summary: Description;
  // How to use it, in a few sentences: its card
  description: Description;
  // Everyday words that find the feature in a search
  keywords: string[];
}

type FeatureTranslations = Partial<Record<LocaleCode, Partial<FeatureText>>>;

interface Feature {
  id: FeatureId;
  icon?: IconName;
  // One button on each row of a list: without a dot, and only the user can choose the row
  repeated?: boolean;
  // What the buttons of the menus it is in open, when they are not named after it
  menus?: FeatureTarget[];
  videos?: FeatureVideos;
  // The texts of a feature that has none in the locale files: a tool of an extension
  text?: Partial<FeatureText>;
  translations?: FeatureTranslations;
}

// Where the button of a feature is
interface FeaturePlace {
  // The route of its page, none when it is around every page
  page?: string;
  // The state of the user interface store that shows the panel it is in, such as "showStepper"
  panel?: string;
}

// A demo shown over the app, from where it was in its card
interface EnlargedVideo {
  feature: FeatureId;
  // In seconds
  start: number;
}

export type {
  EnlargedVideo,
  Feature,
  FeatureGroup,
  FeatureId,
  FeaturePlace,
  FeatureTarget,
  FeatureText,
  FeatureTranslations,
  FeatureVideos,
};
