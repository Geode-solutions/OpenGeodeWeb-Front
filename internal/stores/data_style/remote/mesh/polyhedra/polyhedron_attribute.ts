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

interface UseMeshPolyhedraPolyhedronAttributeStyleReturn {
  meshPolyhedraRemotePolyhedronAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshPolyhedraRemotePolyhedronAttributeItem: (meshId: MeshId) => AttributeItem;
  meshPolyhedraRemotePolyhedronAttributeRange: (meshId: MeshId) => AttributeRange;
  meshPolyhedraRemotePolyhedronAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshPolyhedraRemotePolyhedronAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshPolyhedraRemotePolyhedronAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshPolyhedraRemotePolyhedronAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshPolyhedraRemotePolyhedronAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshPolyhedraRemotePolyhedronAttributeName: (
    meshId: MeshId,
    name: AttributeName,
  ) => Promise<unknown>;
  setMeshPolyhedraRemotePolyhedronAttributeItem: (
    meshId: MeshId,
    item: AttributeItem,
  ) => Promise<unknown>;
  setMeshPolyhedraRemotePolyhedronAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshPolyhedraRemotePolyhedronAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshPolyhedraRemotePolyhedronAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshPolyhedraRemotePolyhedronAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshPolyhedraPolyhedronAttributeStyleReturn };
