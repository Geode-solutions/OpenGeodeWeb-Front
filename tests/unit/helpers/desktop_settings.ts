// Third party imports
import { type Mock, vi } from "vitest";

type WriteSettings = (settings: Record<string, unknown>) => Promise<unknown>;

// Runs as the desktop app: the electron API serves the given app settings and writes through `write`
function mockDesktop(
  appSettings: Record<string, unknown>,
  write?: WriteSettings,
): Mock<WriteSettings> {
  const writeSettings = vi.fn<WriteSettings>(write);
  Object.assign(globalThis, {
    electronAPI: {
      app_settings: appSettings,
      app_settings_write: writeSettings,
    },
  });
  return writeSettings;
}

export { mockDesktop };
export type { WriteSettings };
