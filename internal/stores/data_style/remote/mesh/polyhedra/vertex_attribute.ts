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

interface UseMeshPolyhedraVertexAttributeStyleReturn {
  meshPolyhedraRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolyhedraRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolyhedraRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolyhedraRemoteVertexAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshPolyhedraRemoteVertexAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshPolyhedraRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolyhedraRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshPolyhedraRemoteVertexAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshPolyhedraRemoteVertexAttributeName: (
    meshId: MeshId,
    name: AttributeName,
  ) => Promise<unknown>;
  setMeshPolyhedraRemoteVertexAttributeItem: (
    meshId: MeshId,
    item: AttributeItem,
  ) => Promise<unknown>;
  setMeshPolyhedraRemoteVertexAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshPolyhedraRemoteVertexAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshPolyhedraRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshPolyhedraRemoteVertexAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshPolyhedraVertexAttributeStyleReturn };
