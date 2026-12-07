import type { ImageId } from "@ogw_front/types/identifiers";
// Local imports
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteImageOpacityStyle } from "./opacity";
import { useRemoteImageVisibilityStyle } from "./visibility";
import { whenDefined } from "@ogw_internal/stores/data_style/remote/when_defined";

type ImageStyleStore = ReturnType<typeof useRemoteImageVisibilityStyle> &
  ReturnType<typeof useRemoteImageOpacityStyle> & {
    applyImageRemoteStyle: (imageId: ImageId) => Promise<unknown[]>;
  };

// An image shows its own colors: only its visibility and its opacity are styled
export function useRemoteImageStyle(): ImageStyleStore {
  const dataStyleState = useRemoteDataStyleState();
  const visibilityStyle = useRemoteImageVisibilityStyle();
  const opacityStyle = useRemoteImageOpacityStyle();

  async function applyImageRemoteStyle(imageId: ImageId): Promise<unknown[]> {
    const style = dataStyleState.getStyle(imageId);
    const promiseArray: unknown[] = [];
    for (const key of Object.keys(style)) {
      if (key === "visibility") {
        promiseArray.push(
          whenDefined(visibilityStyle.imageRemoteVisibility(imageId), async (visibility) => {
            const applied = await visibilityStyle.setImageRemoteVisibility(imageId, visibility);
            return applied;
          }),
        );
      } else if (key === "opacity") {
        promiseArray.push(
          whenDefined(opacityStyle.imageRemoteOpacity(imageId), async (opacity) => {
            const applied = await opacityStyle.setImageRemoteOpacity(imageId, opacity);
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

  return { ...visibilityStyle, ...opacityStyle, applyImageRemoteStyle };
}
