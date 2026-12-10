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

interface UseMeshEdgesVertexAttributeStyleReturn {
  meshEdgesRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshEdgesRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshEdgesRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshEdgesRemoteVertexAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshEdgesRemoteVertexAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshEdgesRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshEdgesRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshEdgesRemoteVertexAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshEdgesRemoteVertexAttributeName: (meshId: MeshId, name: AttributeName) => Promise<unknown>;
  setMeshEdgesRemoteVertexAttributeItem: (meshId: MeshId, item: AttributeItem) => Promise<unknown>;
  setMeshEdgesRemoteVertexAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshEdgesRemoteVertexAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshEdgesRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshEdgesRemoteVertexAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshEdgesVertexAttributeStyleReturn };
