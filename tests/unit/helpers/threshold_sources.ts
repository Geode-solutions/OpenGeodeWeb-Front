// Third party imports
import { vi } from "vitest";

// Local imports
import { mockAs } from "@ogw_tests/utils";
import type { useDataStore } from "@ogw_front/stores/data";

// A data store whose every item is `item`
function dataStoreWith(item: Record<string, string>): ReturnType<typeof useDataStore> {
  return mockAs<ReturnType<typeof useDataStore>>({
    item: vi.fn<() => Promise<Record<string, string>>>().mockResolvedValue(item),
  });
}

export { dataStoreWith };
