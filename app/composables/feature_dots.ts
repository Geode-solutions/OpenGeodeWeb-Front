import type { AppVersion, Feature, FeatureId } from "@ogw_front/types/features";
import { compare, validate } from "compare-versions";
import { defineUserSetting, useUserSetting } from "@ogw_front/composables/user_setting";
import type { Ref } from "vue";
import { z } from "zod";

// When the dot of a new feature goes away: once viewed, at the launch after it was viewed, or no dot at all
const DOT_MODES = ["viewed", "nextLaunch", "off"] as const;
type DotMode = (typeof DOT_MODES)[number];

interface OpenedVersions {
  current: AppVersion;
  // The one opened before it, empty on a first launch
  previous: AppVersion;
}

const dotModeSetting = defineUserSetting<DotMode>({
  key: "featureDots",
  schema: z.enum(DOT_MODES),
  fallback: "viewed",
});
const viewedSetting = defineUserSetting<FeatureId[]>({
  key: "viewedFeatures",
  schema: z.array(z.string()),
  fallback: [],
});
const versionsSetting = defineUserSetting<OpenedVersions>({
  key: "openedVersions",
  schema: z.object({ current: z.string(), previous: z.string() }),
  fallback: { current: "", previous: "" },
});

interface FeatureDots {
  dotMode: Ref<DotMode>;
  // Added since the version opened before this one, viewed or not
  isNew: (feature: Feature) => boolean;
  // Whether the button of the feature carries a dot, for itself or for a feature of the panel it opens
  hasDot: (id: FeatureId) => boolean;
  markViewed: (id: FeatureId) => void;
  // To call at launch: without it, no feature is new
  setAppVersion: (version: AppVersion) => void;
}

function useFeatureDots(features: Readonly<Ref<Feature[]>>): FeatureDots {
  const dotMode = useUserSetting(dotModeSetting);
  const viewed = useUserSetting(viewedSetting);
  const versions = useUserSetting(versionsSetting);
  const viewedBeforeLaunch = [...viewed.value];

  function setAppVersion(version: AppVersion): void {
    if (versions.value.current !== version) {
      versions.value = { current: version, previous: versions.value.current };
    }
  }

  function isNew({ isNew: declaredNew = false, since }: Feature): boolean {
    const { previous } = versions.value;
    // A first launch has no previous version: every feature would be new
    if (since === undefined || !validate(since) || !validate(previous)) {
      return declaredNew;
    }
    return declaredNew || compare(since, previous, ">");
  }

  function hasOwnDot(feature: Feature): boolean {
    const cleared = dotMode.value === "viewed" ? viewed.value : viewedBeforeLaunch;
    return dotMode.value !== "off" && isNew(feature) && !cleared.includes(feature.id);
  }

  function hasDot(id: FeatureId): boolean {
    return features.value.some(
      (feature) => (feature.id === id || feature.parent === id) && hasOwnDot(feature),
    );
  }

  function markViewed(id: FeatureId): void {
    const feature = features.value.find((item) => item.id === id);
    if (feature && isNew(feature) && !viewed.value.includes(id)) {
      viewed.value = [...viewed.value, id];
    }
  }

  return { dotMode, isNew, hasDot, markViewed, setAppVersion };
}

export { DOT_MODES, useFeatureDots };
export type { DotMode };
