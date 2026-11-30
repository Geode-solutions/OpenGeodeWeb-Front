import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { FileName } from "@ogw_front/types/files";
import back_schemas from "@geode/opengeodeweb-back/opengeodeweb_back_typed_schemas.js";
import { reloadObject } from "@ogw_front/utils/reload_object";
import { useBackStore } from "@ogw_front/stores/back";

// The time series only adds attributes to the model, so the viewer object is reloaded.
async function applyTimeSeriesWorkflow(filename: FileName, dataId: DataId): Promise<DataId> {
  const backStore = useBackStore();
  await backStore.request({
    schema: back_schemas.opengeodeweb_back.apply_time_series,
    params: { id: dataId, filename },
  });
  await reloadObject(dataId);
  return dataId;
}

export { applyTimeSeriesWorkflow };
