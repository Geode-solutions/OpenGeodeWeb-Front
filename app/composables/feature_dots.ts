import type { Feature, FeatureGroup, FeatureId, FeatureTarget } from "@ogw_front/types/features";
import { defineUserSetting, useUserSetting } from "@ogw_front/composables/user_setting";
import { featureGroup, splitFeatureId } from "@ogw_front/utils/feature_ids";
import type { Ref } from "vue";
import { z } from "zod";

// When the dot of a new feature goes away: once viewed, at the next launch, or no dot at all
const DOT_MODES = ["viewed", "nextLaunch", "off"] as const;
type DotMode = (typeof DOT_MODES)[number];

interface FeaturesSetting {
  dots: DotMode;
  // The features that are not new anymore, by group then name
  viewed: Record<FeatureGroup, Record<string, true>>;
}

const viewedSchema = z.record(z.string(), z.record(z.string(), z.literal(true)));
const featuresSetting = defineUserSetting<FeaturesSetting>({
  key: "features",
  schema: z.object({ dots: z.enum(DOT_MODES), viewed: viewedSchema }),
  fallback: { dots: "viewed", viewed: {} },
});

function isRecorded(viewed: FeaturesSetting["viewed"], id: FeatureId): boolean {
  const { group, name } = splitFeatureId(id);
  return viewed[group]?.[name] === true;
}

function withRecorded(
  viewed: FeaturesSetting["viewed"],
  ids: FeatureId[],
): FeaturesSetting["viewed"] {
  const recorded = { ...viewed };
  for (const id of ids) {
    const { group, name } = splitFeatureId(id);
    recorded[group] = { ...recorded[group], [name]: true };
  }
  return recorded;
}

interface FeatureDots {
  dotMode: Readonly<Ref<DotMode>>;
  setDotMode: (mode: DotMode) => void;
  // Not viewed before this launch
  isNew: (id: FeatureId) => boolean;
  // Whether the button of a feature carries a dot, or the button that opens a group of features
  hasDot: (target: FeatureTarget) => boolean;
  markViewed: (id: FeatureId) => void;
}

function useFeatureDots(features: Readonly<Ref<Feature[]>>): FeatureDots {
  const setting = useUserSetting(featuresSetting);
  const dotMode = computed(() => setting.value.dots);
  const viewedBeforeLaunch = setting.value.viewed;
  const viewedSinceLaunch = shallowRef<ReadonlySet<FeatureId>>(new Set());

  // Until the next launch, every feature shown is recorded at once: an app that crashes has no last moment to do it
  function recordedIn(dots: DotMode): FeatureId[] {
    if (dots !== "nextLaunch") {
      return [];
    }
    return features.value.map(({ id }) => id);
  }

  // The mode and the features in a single write: the storage loses the second of two writes in a row
  function setDotMode(dots: DotMode): void {
    setting.value = { dots, viewed: withRecorded(setting.value.viewed, recordedIn(dots)) };
  }

  function record(ids: FeatureId[]): void {
    const { dots, viewed } = setting.value;
    if (ids.some((id) => !isRecorded(viewed, id))) {
      setting.value = { dots, viewed: withRecorded(viewed, ids) };
    }
  }

  function isNew(id: FeatureId): boolean {
    return dotMode.value !== "off" && !isRecorded(viewedBeforeLaunch, id);
  }

  function hasOwnDot(id: FeatureId): boolean {
    return isNew(id) && (dotMode.value === "nextLaunch" || !viewedSinceLaunch.value.has(id));
  }

  function hasDot(target: FeatureTarget): boolean {
    return features.value.some(
      ({ id, repeated = false, menus = [featureGroup(id)] }) =>
        !repeated && (id === target || menus.includes(target)) && hasOwnDot(id),
    );
  }

  function markViewed(id: FeatureId): void {
    if (dotMode.value !== "off" && features.value.some((feature) => feature.id === id)) {
      viewedSinceLaunch.value = new Set([...viewedSinceLaunch.value, id]);
      record([id]);
    }
  }

  watch(() => recordedIn(dotMode.value), record, { immediate: true });

  return { dotMode, setDotMode, isNew, hasDot, markViewed };
}

export { DOT_MODES, useFeatureDots };
export type { DotMode };
