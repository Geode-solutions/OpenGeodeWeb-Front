import type { BasemapSnapshot } from "@ogw_front/stores/basemap";
import type { CameraManagerSnapshot } from "@ogw_front/stores/camera_manager";
import type { CrsSnapshot } from "@ogw_front/stores/crs";
import type { DataStyleSnapshot } from "@ogw_front/stores/data_style";
import type { HybridViewerImportSnapshot } from "@ogw_internal/stores/hybrid_viewer/vtk_types";
import type { ModelComponentRecord } from "@ogw_internal/stores/data/model/mesh_components";
import type { ModelComponentRelationRecord } from "@ogw_internal/stores/data/model/relations";
import type { NewDataItem } from "@ogw_front/stores/data";
import type { StoreId } from "@ogw_front/types/identifiers";
import type { TopographySnapshot } from "@ogw_front/stores/topography";
import type { TreeviewSnapshot } from "@ogw_front/stores/treeview";
import type { ViewersSnapshot } from "@ogw_internal/stores/viewers/types";

interface ProjectDataSnapshot {
  items: NewDataItem[];
  modelComponents: ModelComponentRecord[];
  modelComponentsRelations: ModelComponentRelationRecord[];
}

// The states of the core stores in a checked project, each at the version its store reads.
// Each store of a viewer is saved under its own id, as the registry exports it
interface ProjectSnapshot {
  viewers?: ViewersSnapshot;
  data?: ProjectDataSnapshot;
  crs?: CrsSnapshot;
  basemap?: BasemapSnapshot;
  topography?: TopographySnapshot;
  cameraManager?: CameraManagerSnapshot;
  [treeviewId: `treeview-${string}`]: TreeviewSnapshot | undefined;
  [hybridViewerId: `hybridViewer-${string}`]: HybridViewerImportSnapshot | undefined;
  [dataStyleId: `dataStyle-${string}`]: DataStyleSnapshot | undefined;
}

// The core store ids, those of the viewers aside: the other stores of a project are restored by the app store
const CORE_STORE_IDS = [
  "viewers",
  "data",
  "crs",
  "basemap",
  "topography",
  "cameraManager",
] as const satisfies readonly (keyof ProjectSnapshot)[];

// Every state of a checked project, by store id
type CheckedStores = ProjectSnapshot & Record<StoreId, unknown>;

export { CORE_STORE_IDS };
export type { CheckedStores, ProjectSnapshot };
