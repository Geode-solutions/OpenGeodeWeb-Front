// The missing files response of the back for the given mandatory files
function missing(files: string[]): object {
  return { has_missing_files: files.length > 0, mandatory_files: files, additional_files: [] };
}

export { missing };
