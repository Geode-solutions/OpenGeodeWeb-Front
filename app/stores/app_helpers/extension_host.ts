import type { ExtensionId } from "@ogw_front/types/identifiers";
import type { PackageVersion } from "@ogw_front/types/server";

// What the host knows of an extension before its code is imported
interface ExtensionContext {
  id: ExtensionId;
  version: PackageVersion;
  port: string;
  serverPort: string | undefined;
}

// Everything the host holds for one extension, created before its code is imported
interface ExtensionRuntime {
  // What `install` receives; its shape is the contract between the host and the extensions
  api: unknown;
  // Rewrites the code of the extension module before it is imported
  transformCode: (code: string) => string;
  // Releases everything the runtime registered, whether the extension installed or not
  dispose: () => Promise<void>;
}

// Implemented by the app: the loader only knows how to ask it for a runtime
interface ExtensionHost {
  // The only API version of extensions it accepts
  apiVersion: string;
  createRuntime: (context: ExtensionContext) => ExtensionRuntime;
}

export type { ExtensionContext, ExtensionHost, ExtensionRuntime };
