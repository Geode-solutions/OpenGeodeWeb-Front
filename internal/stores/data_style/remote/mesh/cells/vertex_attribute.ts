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

interface UseMeshCellsVertexAttributeStyleReturn {
  meshCellsRemoteVertexAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshCellsRemoteVertexAttributeItem: (meshId: MeshId) => AttributeItem;
  meshCellsRemoteVertexAttributeRange: (meshId: MeshId) => AttributeRange;
  meshCellsRemoteVertexAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshCellsRemoteVertexAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshCellsRemoteVertexAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshCellsRemoteVertexAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshCellsRemoteVertexAttribute: (
    meshId: MeshId,
    input: ValidAttributeInput,
  ) => Promise<unknown>;
  setMeshCellsRemoteVertexAttributeName: (meshId: MeshId, name: AttributeName) => Promise<unknown>;
  setMeshCellsRemoteVertexAttributeItem: (meshId: MeshId, item: AttributeItem) => Promise<unknown>;
  setMeshCellsRemoteVertexAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshCellsRemoteVertexAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshCellsRemoteVertexAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshCellsRemoteVertexAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshCellsVertexAttributeStyleReturn };
