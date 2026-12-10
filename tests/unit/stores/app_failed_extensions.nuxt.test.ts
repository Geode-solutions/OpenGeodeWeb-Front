// Third party imports
import { beforeEach, describe, expect, test, vi } from "vitest";

// Local imports
import { setupActivePinia } from "@ogw_tests/utils";
import { useAppStore } from "@ogw_front/stores/app";

vi.setConfig({ testTimeout: 10_000 });

const KILL_SCHEMA_ID = "api/local/extensions/kill";

describe("app store failed extensions", () => {
  beforeEach(() => {
    setupActivePinia();
  });

  test("a successful load clears the failure of the extension", async () => {
    const appStore = useAppStore();
    appStore.setExtensionAPI({});
    appStore.addFailedExtension("late", "did not load");
    const code =
      "export const metadata = { id: 'late', store: () => ({ $id: 'late' }) };" +
      "export async function install() {}";

    await appStore.loadExtension(`data:text/javascript,${encodeURIComponent(code)}`, "5000");

    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });

  test("a failed extension is removed through the kill route", async () => {
    const appStore = useAppStore();
    vi.mocked(appStore.request).mockResolvedValue({});
    appStore.addFailedExtension("bad", "metadata.json is missing");

    await appStore.removeFailedExtension("bad");

    const killed = vi
      .mocked(appStore.request)
      .mock.calls.filter(([{ schema }]) => schema.$id === KILL_SCHEMA_ID)
      .map(([{ params }]) => params);

    expect(killed).toMatchObject([{ extensionId: "bad" }]);
    expect(appStore.getFailedExtensions()).toStrictEqual([]);
  });
});
