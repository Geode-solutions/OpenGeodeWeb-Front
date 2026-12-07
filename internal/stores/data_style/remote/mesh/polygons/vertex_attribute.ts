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

interface UseMeshPolygonsVertexAttributeStyleReturn {
  meshPolygonsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolygonsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolygonsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolygonsRemoteVertexAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshPolygonsRemoteVertexAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshPolygonsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolygonsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshPolygonsRemoteVertexAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshPolygonsRemoteVertexAttributeName: (
    meshId: MeshId,
    name: AttributeName,
  ) => Promise<unknown>;
  setMeshPolygonsRemoteVertexAttributeItem: (
    meshId: MeshId,
    item: AttributeItem,
  ) => Promise<unknown>;
  setMeshPolygonsRemoteVertexAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshPolygonsRemoteVertexAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshPolygonsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshPolygonsRemoteVertexAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshPolygonsVertexAttributeStyleReturn };
