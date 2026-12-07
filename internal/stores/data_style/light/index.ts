import { useLightImageStyle } from "./image/index";
import { useLightMeshStyle } from "./mesh/index";
import { useLightModelStyle } from "./model/index";
import { useLightScene } from "./scene";

type LightStyle = ReturnType<typeof useLightImageStyle> &
  ReturnType<typeof useLightMeshStyle> &
  ReturnType<typeof useLightModelStyle> &
  ReturnType<typeof useLightScene>;

// Every light getter and setter: what the light view draws, read back from the hybrid viewer
export function useLightStyle(): LightStyle {
  return {
    ...useLightImageStyle(),
    ...useLightMeshStyle(),
    ...useLightModelStyle(),
    ...useLightScene(),
  };
}
