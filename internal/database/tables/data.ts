import type { CRS, DefaultCRS } from "@geode/opengeodeweb-back/schema_types";
import type { CreationDate, DataName } from "@ogw_front/types/data";
import type {
  DataIdentified,
  GeodeIdentified,
  GeodeObjectTyped,
  ViewerObjectTyped,
} from "@ogw_front/types/identifiers";
import type { TableDefinition } from "./table_definition";

interface DataItem extends DataIdentified, GeodeIdentified, GeodeObjectTyped, ViewerObjectTyped {
  name: DataName;
  visible: boolean;
  created_at: CreationDate;
  is_viewable?: boolean;
  crs?: CRS;
  // The CRS the data is shown in: for a wire or a well, the 3D one picks its trajectory
  default_crs?: DefaultCRS;
}

const dataTable: TableDefinition = {
  name: "data",
  schema: "data_id",
};

export { dataTable };
export type { DataItem };
