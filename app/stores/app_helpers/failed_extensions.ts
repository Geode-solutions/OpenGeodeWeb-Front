import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { LocalExtensionsRunResponseFailedExtension } from "@geode/opengeodeweb-front/opengeodeweb_front_typed_schemas.js";
import { killExtension } from "@ogw_front/utils/extension.js";

// An extension disabled instead of loaded, with why
type FailedExtension = LocalExtensionsRunResponseFailedExtension;

export function useFailedExtensions(): {
  addFailedExtension: typeof addFailedExtension;
  clearFailedExtension: typeof clearFailedExtension;
  getFailedExtensions: typeof getFailedExtensions;
  removeFailedExtension: typeof removeFailedExtension;
} {
  const failedExtensions = ref<Map<ExtensionId, Omit<FailedExtension, "id">>>(new Map());

  function addFailedExtension(extensionId: ExtensionId, message: string): void {
    failedExtensions.value.set(extensionId, { message });
  }

  function clearFailedExtension(extensionId: ExtensionId): void {
    failedExtensions.value.delete(extensionId);
  }

  function getFailedExtensions(): FailedExtension[] {
    return [...failedExtensions.value].map(([id, { message }]) => ({ id, message }));
  }

  // Deletes the extension on the server (its conf entry, archive and folder), then forgets it
  async function removeFailedExtension(extensionId: ExtensionId): Promise<void> {
    await killExtension(extensionId);
    clearFailedExtension(extensionId);
  }

  return { addFailedExtension, clearFailedExtension, getFailedExtensions, removeFailedExtension };
}

export type { FailedExtension };
