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

interface UseMeshEdgesEdgeAttributeStyleReturn {
  meshEdgesRemoteEdgeAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshEdgesRemoteEdgeAttributeItem: (meshId: MeshId) => AttributeItem;
  meshEdgesRemoteEdgeAttributeRange: (meshId: MeshId) => AttributeRange;
  meshEdgesRemoteEdgeAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshEdgesRemoteEdgeAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshEdgesRemoteEdgeAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshEdgesRemoteEdgeAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshEdgesRemoteEdgeAttribute: (meshId: MeshId, input: ValidAttributeInput) => Promise<unknown>;
  setMeshEdgesRemoteEdgeAttributeName: (meshId: MeshId, name: AttributeName) => Promise<unknown>;
  setMeshEdgesRemoteEdgeAttributeItem: (meshId: MeshId, item: AttributeItem) => Promise<unknown>;
  setMeshEdgesRemoteEdgeAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshEdgesRemoteEdgeAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshEdgesRemoteEdgeAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshEdgesRemoteEdgeAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshEdgesEdgeAttributeStyleReturn };
