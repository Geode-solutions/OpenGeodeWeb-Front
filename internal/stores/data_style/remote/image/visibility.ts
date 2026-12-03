import type { ImageId } from "@ogw_front/types/identifiers";
import type { Visibility } from "@geode/opengeodeweb-viewer/schema_types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useLightImageVisibility } from "@ogw_internal/stores/data_style/light/image/visibility";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.image.visibility;

export function useRemoteImageVisibilityStyle(): {
  imageVisibility: (imageId: ImageId) => Visibility | undefined;
  setImageVisibility: (imageId: ImageId, visibility: Visibility) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const lightImageVisibility = useLightImageVisibility();
  const dataStyleState = useDataStyleState();

  function imageVisibility(imageId: ImageId): Visibility | undefined {
    return dataStyleState.getStyle(imageId).visibility;
  }

  async function setImageVisibility(imageId: ImageId, visibility: Visibility): Promise<unknown> {
    const params = { id: imageId, visibility };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          lightImageVisibility.setLightImageVisibility(imageId, visibility);
          const mutatedId = await dataStyleState.mutateStyle(imageId, { visibility });
          return mutatedId;
        },
      },
    );
    return result;
  }

  return { imageVisibility, setImageVisibility };
}
