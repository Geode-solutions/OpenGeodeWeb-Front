// A dropped file, as the drag and drop reads it from the data transfer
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

// A dropped directory, read in one batch of children then an empty one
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

export { directoryEntry, fileEntry };
