import type { ViewerId, ViewerLink } from "./types";
import { syncGroupIndex, syncGroupLeaders } from "./links";

// A single sync group wears one color; two groups wear a pair of colors that tell them apart. The app may set
// Them, see --ogw-sync-color and --ogw-sync-color-<n>
const SINGLE_COLOR = "var(--ogw-sync-color-single, rgb(var(--v-theme-primary)))";
const PAIR_COLORS = [
  "var(--ogw-sync-color-1, rgb(var(--v-theme-primary)))",
  "var(--ogw-sync-color-2, rgb(var(--v-theme-secondary)))",
];

// The color of the sync group of a viewer, undefined when it is not synced
function viewerSyncColor(
  links: readonly ViewerLink[],
  viewerIds: readonly ViewerId[],
  viewerId: ViewerId,
): string | undefined {
  const index = syncGroupIndex(links, viewerIds, viewerId);
  if (index < 0) {
    return undefined;
  }
  if (syncGroupLeaders(links, viewerIds).length < 2) {
    return SINGLE_COLOR;
  }
  return PAIR_COLORS[index % PAIR_COLORS.length];
}

export { viewerSyncColor };
