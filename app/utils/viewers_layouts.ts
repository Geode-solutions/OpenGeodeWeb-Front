import type { Count, IconName } from "@ogw_front/types/ui";
import type { FeatureId } from "@ogw_front/types/features";

interface ViewersLayout {
  viewers: Count;
  feature: FeatureId;
  icon: IconName;
}

const VIEWERS_LAYOUTS: ViewersLayout[] = [
  { viewers: 1, feature: "viewers.one", icon: "ph-square" },
  { viewers: 2, feature: "viewers.two", icon: "ph-columns" },
  { viewers: 3, feature: "viewers.three", icon: "ph-layout" },
  { viewers: 4, feature: "viewers.four", icon: "ph-squares-four" },
];

export { VIEWERS_LAYOUTS };
