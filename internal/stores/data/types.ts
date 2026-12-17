import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import type { CreationDate, DataName, LightViewable } from "@ogw_front/types/data";
import type {
  DataIdentified,
  GeodeIdentified,
  GeodeObjectTyped,
  ViewerObjectTyped,
} from "@ogw_front/types/identifiers";
import type { Count } from "@ogw_front/types/ui";
import type { DataItem } from "@ogw_internal/database/tables/data";
import type { ModelComponentInput } from "@ogw_internal/stores/data/model/types";

// What the CRS features read of a data: light to copy on each change.
// The type and the default CRS tell the wires and wells without 3D position: they have no CRS to change
type CrsItem = Pick<DataItem, "data_id" | "name" | "crs" | "created_at"> &
  Partial<Pick<DataItem, "geode_object_type" | "default_crs">>;

interface NewDataItem extends DataIdentified, GeodeIdentified, GeodeObjectTyped, ViewerObjectTyped {
  name?: DataName;
  is_viewable?: boolean;
  binary_light_viewable?: LightViewable;
  crs?: CRS;
  // The CRS the data is shown in: for a wire or a well, the 3D one picks its trajectory
  default_crs?: DefaultCRS;
  // Set on saved data: kept by the project snapshot
  created_at?: CreationDate;
  mesh_components?: ModelComponentInput[];
  collection_components?: ModelComponentInput[];
  nb_vertices?: Count;
}

export type { CrsItem, NewDataItem };
