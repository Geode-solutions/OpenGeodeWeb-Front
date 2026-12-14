// Third party imports
import { vi } from "vitest";

// Local imports
import type { AllowedObjectsResponse } from "@ogw_tests/unit/components/ObjectSelectorHelpers";
import { mockAs } from "@ogw_tests/utils";
import type { useBackStore } from "@ogw_front/stores/back";

// The back store answers the allowed objects of each file, none for an unknown file
function mockAllowedObjects(
  backStore: ReturnType<typeof useBackStore>,
  byFile: Record<string, AllowedObjectsResponse>,
): void {
  backStore.request = mockAs<typeof backStore.request>(
    vi.fn<(request: { params: { filename: string } }) => Promise<AllowedObjectsResponse>>(
      async ({ params }) => {
        await Promise.resolve();
        return byFile[params.filename] ?? { allowed_objects: {}, objects_to_load: [] };
      },
    ),
  );
}

export { mockAllowedObjects };
