// A screenshot capture that records its call among the viewer marker requests
function recordingCapture(calls: string[]): () => Promise<string> {
  return async () => {
    calls.push("capture");
    await Promise.resolve();
    return "image";
  };
}

export { recordingCapture };
