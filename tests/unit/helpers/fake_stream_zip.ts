// Node imports
import { readFile } from "node:fs/promises";

// Third party imports
import { vi } from "vitest";

const closeZip = vi.fn<() => Promise<void>>().mockResolvedValue();

// A node-stream-zip archive whose entries all hold the file content: test archives are metadata.json text
class FakeStreamZip {
  public readonly close = closeZip;
  private readonly file: string;

  public constructor({ file }: { file: string }) {
    this.file = file;
  }

  public async entryData(): Promise<Buffer> {
    const content = await readFile(this.file);
    return content;
  }
}

export { FakeStreamZip, closeZip };
