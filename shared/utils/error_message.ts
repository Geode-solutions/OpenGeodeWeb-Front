// The message of a caught value: an Error's message, or the value itself as a string
function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export { errorMessage };
