// Node imports
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

interface ConfStore {
  folder: string;
  values: Record<string, unknown>;
}

// The Conf store shared by every MemoryConf instance, whose config.json sits in confStore.folder
const confStore: ConfStore = { folder: "", values: {} };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// The object holding the last part of a dotted Conf key, created on the way when create is set
function parentOf(
  values: Record<string, unknown>,
  key: string,
  create: boolean,
): Record<string, unknown> | undefined {
  let node: Record<string, unknown> = values;
  for (const part of key.split(".").slice(0, -1)) {
    if (create && !isRecord(node[part])) {
      node[part] = {};
    }
    const child = node[part];
    if (!isRecord(child)) {
      return undefined;
    }
    node = child;
  }
  return node;
}

function lastPart(key: string): string {
  return key.split(".").at(-1) ?? key;
}

// An in-memory Conf store kept in confStore, so every instance of a test shares it
class MemoryConf {
  private readonly store = confStore;

  public get path(): string {
    return path.join(this.store.folder, "config.json");
  }

  public get(key: string, defaultValue?: unknown): unknown {
    return parentOf(this.store.values, key, false)?.[lastPart(key)] ?? defaultValue;
  }

  public set(key: string, value: unknown): void {
    const parent = parentOf(this.store.values, key, true);
    if (parent) {
      parent[lastPart(key)] = value;
    }
  }

  public delete(key: string): void {
    const parent = parentOf(this.store.values, key, false);
    if (parent) {
      Reflect.deleteProperty(parent, lastPart(key));
    }
  }
}

async function useTempConfFolder(): Promise<string> {
  confStore.folder = await mkdtemp(path.join(os.tmpdir(), "ogw-extensions-"));
  confStore.values = {};
  return confStore.folder;
}

async function removeTempConfFolder(): Promise<void> {
  await rm(confStore.folder, { recursive: true, force: true });
}

function registerInConf(extensionId: string, extensionPath: string): void {
  new MemoryConf().set(`extensions.${extensionId}.path`, extensionPath);
}

// Writes a fake archive whose metadata.json is metadata, in the conf folder
async function writeArchive(fileName: string, metadata: object): Promise<string> {
  const filePath = path.join(confStore.folder, fileName);
  await writeFile(filePath, JSON.stringify(metadata));
  return filePath;
}

async function confFolderFiles(): Promise<string[]> {
  const files = await readdir(confStore.folder);
  return files.toSorted();
}

export {
  MemoryConf,
  confFolderFiles,
  registerInConf,
  removeTempConfFolder,
  useTempConfFolder,
  writeArchive,
};
