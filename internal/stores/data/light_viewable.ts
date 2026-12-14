import type { DataId } from "@geode/opengeodeweb-microservice/schema_types";
import type { LightViewable } from "@ogw_front/types/data";
import { dataLightViewablesDb } from "@ogw_internal/database/accessors.js";

const lightViewablesTable = dataLightViewablesDb();

async function getLightViewable(dataId: DataId): Promise<LightViewable | undefined> {
  const record = await lightViewablesTable.get(dataId);
  return record?.binary_light_viewable;
}

// Without a light viewable, the stored one is dropped: it no longer matches the data
async function setLightViewable(
  dataId: DataId,
  binaryLightViewable?: LightViewable,
): Promise<void> {
  if (binaryLightViewable === undefined) {
    await lightViewablesTable.delete(dataId);
    return;
  }
  await lightViewablesTable.put({ data_id: dataId, binary_light_viewable: binaryLightViewable });
}

export { getLightViewable, setLightViewable };
