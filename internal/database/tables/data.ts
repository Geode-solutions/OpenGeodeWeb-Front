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
  // Its active 3D CRS, else its 2D one, else its 1D one: a 1D one tells it cannot be georeferenced
  default_crs?: DefaultCRS;
  // The CRS chosen to show it in, kept with the project: else it is shown in its default CRS
  displayed_crs?: DefaultCRS;
}

const dataTable: TableDefinition = {
  name: "data",
  schema: "data_id",
};

export { dataTable };
export type { DataItem };
