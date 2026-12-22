// Wslink sends a Python exception as its repr, e.g. ValueError('No BRep object found')
const PYTHON_REPR = /^(?<name>[A-Za-z_][\w.]*)\((?<args>.*)\)$/su;
const QUOTED_STRING = /^(?<quote>['"])(?<content>.*)\k<quote>$/su;
const PYTHON_ESCAPE = /\\(?<escaped>[\\'"nrt])/gu;
// The repr of a flat dict, e.g. {'code': 404, 'name': "can't"}: a quoted string is read as a whole, whatever it contains
const PYTHON_STRING = String.raw`'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"`;
const PYTHON_VALUE = String.raw`${PYTHON_STRING}|[\w.+\-]+`;
const PYTHON_ITEM = String.raw`(?:${PYTHON_STRING}): (?:${PYTHON_VALUE})`;
const PYTHON_DICT = new RegExp(String.raw`^\{${PYTHON_ITEM}(?:, ${PYTHON_ITEM})*\}$`, "su");
const PYTHON_DICT_ITEMS = new RegExp(
  String.raw`(?<key>${PYTHON_STRING}): (?<value>${PYTHON_VALUE})`,
  "gsu",
);
const PYTHON_INTEGER = /^-?\d+$/u;
const CONTROL_CHARACTERS = new Map([
  ["n", "\n"],
  ["r", "\r"],
  ["t", "\t"],
]);

// A field of an error response, by its name
type FieldName = string;

// What the text of an exception tells of its error response
interface PythonException {
  code?: number;
  name?: string;
  description?: string;
}

// A single pass, so that an escaped backslash followed by a letter is not read as a control character
function unescapePython(content: string): string {
  return content.replaceAll(
    PYTHON_ESCAPE,
    (_match, escaped: string) => CONTROL_CHARACTERS.get(escaped) ?? escaped,
  );
}

function parsePythonString(repr: string): string | undefined {
  const content = QUOTED_STRING.exec(repr)?.groups?.content;
  if (content === undefined) {
    return undefined;
  }
  return unescapePython(content);
}

// The viewer raises some errors with their fields: ValueError({'code': 404, 'name': 'Not found', 'description': '...'})
function parseErrorDict(args: string): PythonException | undefined {
  if (!PYTHON_DICT.test(args)) {
    return undefined;
  }
  const values = new Map<FieldName | undefined, string>();
  for (const { groups } of args.matchAll(PYTHON_DICT_ITEMS)) {
    values.set(parsePythonString(groups?.key ?? ""), groups?.value ?? "");
  }
  const code = values.get("code") ?? "";
  const name = parsePythonString(values.get("name") ?? "");
  const description = parsePythonString(values.get("description") ?? "");
  if (!PYTHON_INTEGER.test(code) || name === undefined || description === undefined) {
    return undefined;
  }
  return { code: Number(code), name, description };
}

function parsePythonException(repr: string | undefined): PythonException {
  if (repr === undefined) {
    return {};
  }
  const match = PYTHON_REPR.exec(repr.trim());
  if (!match?.groups) {
    return { description: repr };
  }
  const { name } = match.groups;
  const args = match.groups.args?.trim() ?? "";
  const errorDict = parseErrorDict(args);
  if (errorDict !== undefined) {
    return errorDict;
  }
  const description = parsePythonString(args) ?? args;
  // The message of a KeyError is only the missing key, which says nothing by itself
  if (name === "KeyError" && description !== "") {
    return { name, description: `${name}: ${description}` };
  }
  return { name, description };
}

export { parsePythonException };
