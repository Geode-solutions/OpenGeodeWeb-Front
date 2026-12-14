import type { BasemapSnapshot } from "@ogw_front/stores/basemap";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { CameraSnapshot } from "@ogw_internal/stores/hybrid_viewer/camera";
import type { DataStyleSnapshot } from "@ogw_front/stores/data_style";
import type { ModelComponentRecord } from "@ogw_internal/stores/data/model/mesh_components";
import type { ModelComponentRelationRecord } from "@ogw_internal/stores/data/model/relations";
import type { NewDataItem } from "@ogw_front/stores/data";
import type { StoreId } from "@ogw_front/types/identifiers";
import type { TreeviewSnapshot } from "@ogw_front/stores/treeview";

interface ProjectDataSnapshot {
  items: NewDataItem[];
  modelComponents: ModelComponentRecord[];
  modelComponentsRelations: ModelComponentRelationRecord[];
}

// The states of the core stores in a checked project, each at the version its store reads
interface ProjectSnapshot {
  treeview?: TreeviewSnapshot;
  data?: ProjectDataSnapshot;
  hybridViewer?: CameraSnapshot;
  dataStyle?: DataStyleSnapshot;
  crs?: { projectCrs?: CRS };
  basemap?: BasemapSnapshot;
}

// The core store ids: the other stores of a project are restored by the app store
const CORE_STORE_IDS = [
  "treeview",
  "data",
  "hybridViewer",
  "dataStyle",
  "crs",
  "basemap",
] as const satisfies readonly (keyof ProjectSnapshot)[];

// Every state of a checked project, by store id
type CheckedStores = ProjectSnapshot & Record<StoreId, unknown>;

export { CORE_STORE_IDS };
export type { CheckedStores, ProjectSnapshot };
