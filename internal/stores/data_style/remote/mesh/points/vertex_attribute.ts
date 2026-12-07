import type {
  AttributeColorMap,
  AttributeRange,
  AttributeTimeStep,
} from "@ogw_front/types/attribute";
import type {
  AttributeItem,
  AttributeName,
  AttributeRangeMaximum,
  AttributeRangeMinimum,
  ColorRGBA,
} from "@geode/opengeodeweb-viewer/schema_types";
import type {
  AttributeStoredConfig,
  ValidAttributeInput,
} from "@ogw_internal/stores/data_style/remote/attribute_types";
import type { MeshId } from "@ogw_front/types/identifiers";

interface UseMeshPointsVertexAttributeStyleReturn {
  meshPointsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPointsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPointsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPointsRemoteVertexAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshPointsRemoteVertexAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshPointsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPointsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshPointsRemoteVertexAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshPointsRemoteVertexAttributeName: (meshId: MeshId, name: AttributeName) => Promise<unknown>;
  setMeshPointsRemoteVertexAttributeItem: (meshId: MeshId, item: AttributeItem) => Promise<unknown>;
  setMeshPointsRemoteVertexAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshPointsRemoteVertexAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshPointsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshPointsRemoteVertexAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshPointsVertexAttributeStyleReturn };
