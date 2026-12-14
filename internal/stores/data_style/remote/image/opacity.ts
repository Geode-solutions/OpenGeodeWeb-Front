import type { ImageId } from "@ogw_front/types/identifiers";
import type { Opacity } from "@geode/opengeodeweb-viewer/schema_types";
import type { ViewerId } from "@ogw_internal/stores/viewers/types";
// Third party imports
import viewer_schemas from "@geode/opengeodeweb-viewer/opengeodeweb_viewer_typed_schemas.js";

// Local imports
import { useLightImageOpacity } from "@ogw_internal/stores/data_style/light/image/opacity";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useViewerStore } from "@ogw_front/stores/viewer";

// Local constants
const schema = viewer_schemas.opengeodeweb_viewer.image.opacity;

export function useRemoteImageOpacityStyle(viewerId: ViewerId): {
  imageRemoteOpacity: (imageId: ImageId) => Opacity | undefined;
  setImageRemoteOpacity: (imageId: ImageId, opacity: Opacity) => Promise<unknown>;
} {
  const viewerStore = useViewerStore();
  const imageLightOpacity = useLightImageOpacity(viewerId);
  const dataStyleState = useRemoteDataStyleState(viewerId);

  function imageRemoteOpacity(imageId: ImageId): Opacity | undefined {
    // oxlint-disable-next-line no-unsafe-type-assertion -- opacity shape is defined by the data style schema.
    return dataStyleState.getStyle(imageId).opacity as Opacity | undefined;
  }

  async function setImageRemoteOpacity(imageId: ImageId, opacity: Opacity): Promise<unknown> {
    const params = { viewer_id: viewerId, id: imageId, opacity };
    const result = await viewerStore.request(
      { schema, params },
      {
        response_function: async () => {
          imageLightOpacity.setImageLightOpacity(imageId, opacity);
          const mutatedId = await dataStyleState.mutateStyle(imageId, { opacity });
          return mutatedId;
        },
      },
    );
    return result;
  }

  return { imageRemoteOpacity, setImageRemoteOpacity };
}
