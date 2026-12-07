import { Dexie } from "dexie";
import type { TableSchemas } from "./types";
import { cameraPositionsTable } from "./tables/camera_positions";
import { dataLightViewablesTable } from "./tables/data_light_viewables";
import { dataStyleTable } from "./tables/data_style";
import { dataTable } from "./tables/data";
import { modelComponentDataStyleTable } from "./tables/model_component_datastyle";
import { modelComponentLightViewablesTable } from "./tables/model_component_light_viewables";
import { modelComponentTypeDataStyleTable } from "./tables/model_component_type_datastyle";
import { modelComponentsRelationTable } from "./tables/model_components_relation";
import { modelComponentsTable } from "./tables/model_components";
import { modelPhysicalPropertiesTable } from "./tables/model_physical_properties";
import { sceneStyleTable } from "./tables/scene_style";
import { treeviewConfigTable } from "./tables/treeview_config";

export class BaseDatabase extends Dexie {
  public static get initialStores(): TableSchemas {
    return {
      [dataTable.name]: dataTable.schema,
      [dataLightViewablesTable.name]: dataLightViewablesTable.schema,
      [modelComponentsTable.name]: modelComponentsTable.schema,
      [modelComponentLightViewablesTable.name]: modelComponentLightViewablesTable.schema,
      [dataStyleTable.name]: dataStyleTable.schema,
      [modelComponentDataStyleTable.name]: modelComponentDataStyleTable.schema,
      [modelComponentTypeDataStyleTable.name]: modelComponentTypeDataStyleTable.schema,
      [modelComponentsRelationTable.name]: modelComponentsRelationTable.schema,
      [modelPhysicalPropertiesTable.name]: modelPhysicalPropertiesTable.schema,
      [cameraPositionsTable.name]: cameraPositionsTable.schema,
      [sceneStyleTable.name]: sceneStyleTable.schema,
      [treeviewConfigTable.name]: treeviewConfigTable.schema,
    };
  }

  public async clear(): Promise<void> {
    await Promise.all(
      this.tables.map(async (table) => {
        await table.clear();
      }),
    );
  }
}
