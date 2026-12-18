import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { lightEntryStyler } from "./entry_styler";
import { registerEntryStyler } from "@ogw_internal/stores/hybrid_viewer/entry_styler";
import { useLightImageStyle } from "./image/index";
import { useLightMeshStyle } from "./mesh/index";
import { useLightModelStyle } from "./model/index";
import { useLightRestyle } from "./restyle";
import { useLightScene } from "./scene";

type LightStyle = ReturnType<typeof useLightImageStyle> &
  ReturnType<typeof useLightMeshStyle> &
  ReturnType<typeof useLightModelStyle> &
  ReturnType<typeof useLightRestyle> &
  ReturnType<typeof useLightScene>;

// Every light getter and setter: what the light view draws, read back from the hybrid viewer.
// The hybrid viewer draws its entries with the stored styles
export function useLightStyle(viewerId: ViewerId): LightStyle {
  registerEntryStyler(viewerId, lightEntryStyler(viewerId));
  return {
    ...useLightImageStyle(viewerId),
    ...useLightMeshStyle(viewerId),
    ...useLightModelStyle(viewerId),
    ...useLightRestyle(viewerId),
    ...useLightScene(viewerId),
  };
}
