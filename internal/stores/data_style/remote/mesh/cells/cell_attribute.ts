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

interface UseMeshCellsCellAttributeStyleReturn {
  meshCellsRemoteCellAttributeName: (meshId: MeshId) => AttributeName | undefined;
  meshCellsRemoteCellAttributeItem: (meshId: MeshId) => AttributeItem;
  meshCellsRemoteCellAttributeRange: (meshId: MeshId) => AttributeRange;
  meshCellsRemoteCellAttributeTimeStep: (meshId: MeshId) => AttributeTimeStep | undefined;
  setMeshCellsRemoteCellAttributeTimeStep: (
    meshId: MeshId,
    timeStep: AttributeTimeStep,
  ) => Promise<unknown>;
  meshCellsRemoteCellAttributeColorMap: (meshId: MeshId) => AttributeColorMap | undefined;
  meshCellsRemoteCellAttributeStoredConfig: (
    meshId: MeshId,
    name: AttributeName | undefined,
    item: AttributeItem,
  ) => AttributeStoredConfig;
  setMeshCellsRemoteCellAttribute: (meshId: MeshId, input: ValidAttributeInput) => Promise<unknown>;
  setMeshCellsRemoteCellAttributeName: (meshId: MeshId, name: AttributeName) => Promise<unknown>;
  setMeshCellsRemoteCellAttributeItem: (meshId: MeshId, item: AttributeItem) => Promise<unknown>;
  setMeshCellsRemoteCellAttributeRange: (
    meshId: MeshId,
    minimum: AttributeRangeMinimum,
    maximum: AttributeRangeMaximum,
  ) => Promise<unknown>;
  setMeshCellsRemoteCellAttributeColorMap: (
    meshId: MeshId,
    colorMap: AttributeColorMap,
  ) => Promise<unknown>;
  meshCellsRemoteCellAttributeNoDataColor: (meshId: MeshId) => ColorRGBA;
  setMeshCellsRemoteCellAttributeNoDataColor: (
    meshId: MeshId,
    no_data_color: ColorRGBA,
  ) => Promise<unknown>;
}
export type { UseMeshCellsCellAttributeStyleReturn };
