import { useLightImageOpacity } from "./opacity";
import { useLightImageVisibility } from "./visibility";

type LightImageStyle = ReturnType<typeof useLightImageOpacity> &
  ReturnType<typeof useLightImageVisibility>;

// The light getters and setters of an image
export function useLightImageStyle(): LightImageStyle {
  return {
    ...useLightImageOpacity(),
    ...useLightImageVisibility(),
  };
}
