import type { ImageId } from "@ogw_front/types/identifiers";
// Local imports
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useImageOpacityStyle } from "./opacity";
import { useImageVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

type ImageStyleStore = ReturnType<typeof useImageVisibilityStyle> &
  ReturnType<typeof useImageOpacityStyle> & {
    applyImageStyle: (imageId: ImageId) => Promise<unknown[]>;
  };

// An image shows its own colors: only its visibility and its opacity are styled
export function useImageStyle(): ImageStyleStore {
  const dataStyleState = useDataStyleState();
  const visibilityStyle = useImageVisibilityStyle();
  const opacityStyle = useImageOpacityStyle();

  async function applyImageStyle(imageId: ImageId): Promise<unknown[]> {
    const style = dataStyleState.getStyle(imageId);
    const promiseArray: unknown[] = [];
    for (const key of Object.keys(style)) {
      if (key === "visibility") {
        promiseArray.push(
          whenDefined(visibilityStyle.imageVisibility(imageId), async (visibility) => {
            const applied = await visibilityStyle.setImageVisibility(imageId, visibility);
            return applied;
          }),
        );
      } else if (key === "opacity") {
        promiseArray.push(
          whenDefined(opacityStyle.imageOpacity(imageId), async (opacity) => {
            const applied = await opacityStyle.setImageOpacity(imageId, opacity);
            return applied;
          }),
        );
      } else if (key !== "data_id") {
        throw new Error(`Unknown image key: ${key}`);
      }
    }
    const results = await Promise.all(promiseArray);
    return results;
  }

  return { ...visibilityStyle, ...opacityStyle, applyImageStyle };
}
