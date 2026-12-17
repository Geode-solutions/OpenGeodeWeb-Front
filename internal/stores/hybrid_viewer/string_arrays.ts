// Vtk.js reads no String data array, and OpenGeode writes one in the field data of its files: the
// Name of their coordinate system. The parts only draw geometry and attributes, so the String arrays
// Are left out before vtk.js reads a light viewable.
const APPENDED_DATA = new TextEncoder().encode("<AppendedData");
const STRING_ARRAY = /<DataArray\b[^>]*\btype="String"[^>]*(?:\/>|>[^<]*<\/DataArray>)/gu;

// The XML part of the file: the appended raw data after it may hold any byte
function xmlEnd(bytes: Uint8Array): number {
  const [first = 0] = APPENDED_DATA;
  for (let index = bytes.indexOf(first); index !== -1; index = bytes.indexOf(first, index + 1)) {
    if (APPENDED_DATA.every((byte, offset) => bytes[index + offset] === byte)) {
      return index;
    }
  }
  return bytes.length;
}

function withoutStringArrays(buffer: ArrayBuffer): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  // One character per byte: the indices of the text are those of the bytes
  const xml = new TextDecoder("windows-1252").decode(bytes.subarray(0, xmlEnd(bytes)));
  const removed = [...xml.matchAll(STRING_ARRAY)];
  if (removed.length === 0) {
    return buffer;
  }
  const kept: Uint8Array[] = [];
  let start = 0;
  for (const match of removed) {
    kept.push(bytes.subarray(start, match.index));
    start = match.index + match[0].length;
  }
  kept.push(bytes.subarray(start));
  const result = new Uint8Array(kept.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of kept) {
    result.set(part, offset);
    offset += part.length;
  }
  return result.buffer;
}

export { withoutStringArrays };
