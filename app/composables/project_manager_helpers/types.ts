import type { BasemapSnapshot } from "@ogw_front/stores/basemap";
import type { CRS } from "@geode/opengeodeweb-back/schema_types";
import type { CameraSnapshot } from "@ogw_internal/stores/hybrid_viewer/camera";
import type { DataStyleSnapshot } from "@ogw_front/stores/data_style";
import type { LegacyDataId } from "@ogw_front/utils/legacy_data_id";
import type { ModelComponentRecord } from "@ogw_internal/stores/data/model/mesh_components";
import type { ModelComponentRelationRecord } from "@ogw_internal/stores/data/model/relations";
import type { NewDataItem } from "@ogw_front/stores/data";
import type { TreeviewSnapshot } from "@ogw_front/stores/treeview";
import type { ViewersSnapshot } from "@ogw_internal/stores/viewers/types";
// Projects saved before data_id existed hold the data id of their rows as `id`
interface ProjectDataSnapshot {
  items: (LegacyDataId<NewDataItem> | NewDataItem)[];
  modelComponents: (LegacyDataId<ModelComponentRecord> | ModelComponentRecord)[];
  modelComponentsRelations: (
    | LegacyDataId<ModelComponentRelationRecord>
    | ModelComponentRelationRecord
  )[];
}

// Each store of a viewer is saved under its own id, as the registry exports it
interface ProjectSnapshot {
  viewers?: ViewersSnapshot;
  data?: ProjectDataSnapshot;
  crs?: { projectCrs?: CRS };
  basemap?: BasemapSnapshot;
  [treeviewId: `treeview-${string}`]: TreeviewSnapshot | undefined;
  [hybridViewerId: `hybridViewer-${string}`]: CameraSnapshot | undefined;
  [dataStyleId: `dataStyle-${string}`]: DataStyleSnapshot | undefined;
  // Projects saved with a single viewer hold the stores of that viewer under their own name
  treeview?: TreeviewSnapshot;
  hybridViewer?: CameraSnapshot;
  dataStyle?: DataStyleSnapshot;
}

export type { ProjectSnapshot };
