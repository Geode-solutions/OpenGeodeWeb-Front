import type { ImageId } from "@ogw_front/types/identifiers";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightImageVisibility } from "@ogw_internal/stores/data_style/light/image/visibility";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.image.visibility;

export function useRemoteImageVisibilityStyle(viewerId: ViewerId): {
  imageRemoteVisibility: (imageId: ImageId) => Visibility | undefined;
  setImageRemoteVisibility: (imageId: ImageId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const imageLightVisibility = useLightImageVisibility(viewerId);
  const dataStyleState = useRemoteDataStyleState(viewerId);

  function imageRemoteVisibility(imageId: ImageId): Visibility | undefined {
    return dataStyleState.getStyle(imageId).visibility;
  }

  async function setImageRemoteVisibility(
    imageId: ImageId,
    visibility: Visibility,
  ): Promise<unknown> {
    const params = { viewer_id: viewerId, id: imageId, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          imageLightVisibility.setImageLightVisibility(imageId, visibility);
          const mutatedId = await dataStyleState.mutateStyle(imageId, { visibility });
          return mutatedId;
        },
      },
    );
    return result;
  }

  return { imageRemoteVisibility, setImageRemoteVisibility };
}
