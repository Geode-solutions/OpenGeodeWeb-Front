// A project file this app cannot open: its message is shown to the user as is
class ProjectFileError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ProjectFileError";
  }
}

export { ProjectFileError };
