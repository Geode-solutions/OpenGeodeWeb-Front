function fileEntry(file: File): object {
  return {
    isFile: true,
    isDirectory: false,
    name: file.name,
    file: (resolve: (value: File) => void): void => {
      resolve(file);
    },
  };
}

function directoryEntry(name: string, children: unknown[]): object {
  return {
    isFile: false,
    isDirectory: true,
    name,
    createReader: (): object => {
      const batches = [children, []];
      return {
        readEntries: (resolve: (entries: unknown[]) => void): void => {
          resolve(batches.shift() ?? []);
        },
      };
    },
  };
}

function missing(files: string[]): object {
  return { has_missing_files: files.length > 0, mandatory_files: files, additional_files: [] };
}

export { directoryEntry, fileEntry, missing };
