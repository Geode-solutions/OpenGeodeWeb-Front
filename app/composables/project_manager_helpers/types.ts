import type { BasemapSnapshot } from "@ogw_front/stores/basemap";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { CameraSnapshot } from "@ogw_internal/stores/hybrid_viewer/camera";
import type { DataStyleSnapshot } from "@ogw_front/stores/data_style";
import type { ModelComponentRecord } from "@ogw_internal/stores/data/model/mesh_components";
import type { ModelComponentRelationRecord } from "@ogw_internal/stores/data/model/relations";
import type { NewDataItem } from "@ogw_front/stores/data";
import type { TreeviewSnapshot } from "@ogw_front/stores/treeview";

interface ProjectDataSnapshot {
  items: NewDataItem[];
  modelComponents: ModelComponentRecord[];
  modelComponentsRelations: ModelComponentRelationRecord[];
}

interface ProjectSnapshot {
  treeview?: TreeviewSnapshot;
  data?: ProjectDataSnapshot;
  hybridViewer?: CameraSnapshot;
  dataStyle?: DataStyleSnapshot;
  crs?: { projectCrs?: CRS };
  basemap?: BasemapSnapshot;
}

export type { ProjectSnapshot };
