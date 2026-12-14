import type { ViewerId } from "@ogw_internal/stores/viewers/types";
import { useLightStyle } from "@ogw_internal/stores/data_style/light/index";
import { useRemoteAttributeTimeStepStyle } from "@ogw_internal/stores/data_style/remote/time_step";
import { useRemoteDataStyleState } from "@ogw_internal/stores/data_style/remote/state";
import { useRemoteImageStyle } from "@ogw_internal/stores/data_style/remote/image/index";
import { useRemoteMeshStyle } from "@ogw_internal/stores/data_style/remote/mesh/index";
import { useRemoteModelStyle } from "@ogw_internal/stores/data_style/remote/model/index";
import { useRemoteSceneStyle } from "@ogw_internal/stores/data_style/remote/scene";

interface DataStyles {
  dataStyleState: ReturnType<typeof useRemoteDataStyleState>;
  imageStyleStore: ReturnType<typeof useRemoteImageStyle>;
  meshStyleStore: ReturnType<typeof useRemoteMeshStyle>;
  modelStyleStore: ReturnType<typeof useRemoteModelStyle>;
  sceneStyleStore: ReturnType<typeof useRemoteSceneStyle>;
  attributeTimeStepStyle: ReturnType<typeof useRemoteAttributeTimeStepStyle>;
  lightStyleStore: ReturnType<typeof useLightStyle>;
}

// The remote and light styles the data style store of a viewer is made of
export function useDataStyles(viewerId: ViewerId): DataStyles {
  return {
    dataStyleState: useRemoteDataStyleState(viewerId),
    imageStyleStore: useRemoteImageStyle(viewerId),
    meshStyleStore: useRemoteMeshStyle(viewerId),
    modelStyleStore: useRemoteModelStyle(viewerId),
    sceneStyleStore: useRemoteSceneStyle(viewerId),
    attributeTimeStepStyle: useRemoteAttributeTimeStepStyle(viewerId),
    lightStyleStore: useLightStyle(viewerId),
  };
}
