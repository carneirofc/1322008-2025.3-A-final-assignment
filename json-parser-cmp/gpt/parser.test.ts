import { assertEquals, assertThrows } from "@std/assert";
import { parseJSON } from "./parser.ts";

// =============================================================================
// Helper: compare parseJSON output against native JSON.parse
// =============================================================================
function assertMatchesNative(input: string, description?: string) {
  const expected = JSON.parse(input);
  const actual = parseJSON(input);
  assertEquals(actual, expected, description ?? `Failed for: ${input.slice(0, 80)}`);
}

function assertRejects(input: string, description?: string) {
  assertThrows(
    () => parseJSON(input),
    Error,
    undefined,
    description ?? `Expected error for: ${input.slice(0, 80)}`,
  );
}

// =============================================================================
// 1. Primitives
// =============================================================================

Deno.test("primitives — null", () => {
  assertMatchesNative("null");
});

Deno.test("primitives — true", () => {
  assertMatchesNative("true");
});

Deno.test("primitives — false", () => {
  assertMatchesNative("false");
});

Deno.test("primitives — simple string", () => {
  assertMatchesNative('"hello world"');
});

Deno.test("primitives — empty string", () => {
  assertMatchesNative('""');
});

Deno.test("primitives — integer", () => {
  assertMatchesNative("42");
});

Deno.test("primitives — negative integer", () => {
  assertMatchesNative("-17");
});

Deno.test("primitives — zero", () => {
  assertMatchesNative("0");
});

Deno.test("primitives — negative zero", () => {
  assertEquals(parseJSON("-0"), -0);
});

Deno.test("primitives — decimal", () => {
  assertMatchesNative("3.14159");
});

// =============================================================================
// 2. Numbers — edge cases
// =============================================================================

Deno.test("numbers — scientific notation (lowercase e)", () => {
  assertMatchesNative("1e10");
});

Deno.test("numbers — scientific notation (uppercase E)", () => {
  assertMatchesNative("2E5");
});

Deno.test("numbers — scientific notation with positive sign", () => {
  assertMatchesNative("1e+2");
});

Deno.test("numbers — scientific notation with negative sign", () => {
  assertMatchesNative("5e-3");
});

Deno.test("numbers — complex scientific notation", () => {
  assertMatchesNative("-6.022e+23");
});

Deno.test("numbers — very small scientific", () => {
  assertMatchesNative("1.23456789e-10");
});

Deno.test("numbers — max safe integer", () => {
  assertMatchesNative("9007199254740991");
});

// =============================================================================
// 3. Strings — escape sequences
// =============================================================================

Deno.test("strings — escaped double quote", () => {
  assertMatchesNative('"He said \\"hello\\""');
});

Deno.test("strings — escaped backslash", () => {
  assertMatchesNative('"C:\\\\Users\\\\test"');
});

Deno.test("strings — escaped newline", () => {
  assertMatchesNative('"line1\\nline2"');
});

Deno.test("strings — escaped tab", () => {
  assertMatchesNative('"col1\\tcol2"');
});

Deno.test("strings — escaped slash", () => {
  assertMatchesNative('"a\\/b\\/c"');
});

Deno.test("strings — escaped backspace and form feed", () => {
  assertMatchesNative('"\\b\\f"');
});

Deno.test("strings — escaped carriage return", () => {
  assertMatchesNative('"\\r"');
});

Deno.test("strings — unicode escape (accented)", () => {
  assertMatchesNative('"\\u00e9\\u00e0\\u00fc"');
});

Deno.test("strings — unicode escape (CJK)", () => {
  assertMatchesNative('"\\u4e16\\u754c"');
});

Deno.test("strings — unicode escape (math symbols)", () => {
  assertMatchesNative('"\\u2200\\u2203\\u2205"');
});

Deno.test("strings — mixed escape sequences", () => {
  assertMatchesNative('"line1\\nline2\\ttab \\"quoted\\" back\\\\slash"');
});

// =============================================================================
// 4. Arrays
// =============================================================================

Deno.test("arrays — empty array", () => {
  assertMatchesNative("[]");
});

Deno.test("arrays — single element", () => {
  assertMatchesNative("[1]");
});

Deno.test("arrays — multiple types", () => {
  assertMatchesNative('[1, "two", true, false, null]');
});

Deno.test("arrays — nested arrays", () => {
  assertMatchesNative("[[1, 2], [3, [4, 5]]]");
});

Deno.test("arrays — mixed nested", () => {
  assertMatchesNative(
    '[1, "two", true, false, null, [3, 4, [5, 6]], {"key": "value", "nested": [7, 8, 9]}]',
  );
});

// =============================================================================
// 5. Objects
// =============================================================================

Deno.test("objects — empty object", () => {
  assertMatchesNative("{}");
});

Deno.test("objects — simple key-value", () => {
  assertMatchesNative('{"name": "John", "age": 30}');
});

Deno.test("objects — nested objects", () => {
  assertMatchesNative('{"a": {"b": {"c": "deep"}}}');
});

Deno.test("objects — mixed values", () => {
  assertMatchesNative(
    '{"str": "hello", "num": 42, "bool": true, "nil": null, "arr": [1,2,3], "obj": {"x": 1}}',
  );
});

Deno.test("objects — empty nested structures", () => {
  assertMatchesNative('{"empty_object": {}, "empty_array": [], "nested_empty": {"a": {}, "b": [], "c": {"d": []}}}');
});

// =============================================================================
// 6. Whitespace handling
// =============================================================================

Deno.test("whitespace — leading and trailing spaces", () => {
  assertMatchesNative("   42   ");
});

Deno.test("whitespace — tabs and newlines", () => {
  assertMatchesNative('\t\n{\n\t"key"\t:\t"value"\n}\n');
});

Deno.test("whitespace — excessive spacing in object", () => {
  assertMatchesNative('   {   "key1"   :   "value1"   ,   "key2"   :   [   1   ,   2   ,   3   ]   }   ');
});

// =============================================================================
// 7. Fixture files — valid JSON (compared against JSON.parse)
// =============================================================================

const VALID_FIXTURES = [
  "simple-object",
  "nested-deep",
  "array-mixed",
  "escaped-strings",
  "numbers",
  "whitespace",
  "empty-structures",
  "unicode-strings",
];

for (const name of VALID_FIXTURES) {
  Deno.test(`fixture (valid) — ${name}.json`, async () => {
    const raw = await Deno.readTextFile(new URL(`../fixtures/valid/${name}.json`, import.meta.url));
    assertMatchesNative(raw, `Fixture: ${name}.json`);
  });
}

// =============================================================================
// 8. Deeply nested — stress test
// =============================================================================

Deno.test("deep nesting — 10 levels from fixture", async () => {
  const raw = await Deno.readTextFile(new URL("../fixtures/valid/nested-deep.json", import.meta.url));
  assertMatchesNative(raw);
});

Deno.test("deep nesting — 50 levels array", () => {
  const open = "[".repeat(50);
  const close = "]".repeat(50);
  const input = `${open}1${close}`;
  assertMatchesNative(input);
});

Deno.test("deep nesting — 50 levels object", () => {
  let json = '"leaf"';
  for (let i = 49; i >= 0; i--) {
    json = `{"k${i}": ${json}}`;
  }
  assertMatchesNative(json);
});

// =============================================================================
// 9. Invalid JSON — must throw Error
// =============================================================================

const INVALID_FIXTURES = [
  "trailing-comma-object",
  "trailing-comma-array",
  "single-quotes",
  "unquoted-key",
  "leading-zero",
  "unterminated-string",
  "extra-content",
];

for (const name of INVALID_FIXTURES) {
  Deno.test(`fixture (invalid) — ${name}.json`, async () => {
    const raw = await Deno.readTextFile(new URL(`../fixtures/invalid/${name}.json`, import.meta.url));
    assertThrows(
      () => parseJSON(raw),
      Error,
      undefined,
      `Expected error for fixture: ${name}.json`,
    );
  });
}

Deno.test("invalid — empty string", () => {
  assertRejects("");
});

Deno.test("invalid — bare word", () => {
  assertRejects("undefined");
});

Deno.test("invalid — bare NaN", () => {
  assertRejects("NaN");
});

Deno.test("invalid — bare Infinity", () => {
  assertRejects("Infinity");
});

Deno.test("invalid — single value comma", () => {
  assertRejects(",");
});

Deno.test("invalid — leading zeros in number", () => {
  assertRejects("007");
});

Deno.test("invalid — plus sign in number", () => {
  assertRejects("+1");
});

Deno.test("invalid — trailing comma in object", () => {
  assertRejects('{"a": 1,}');
});

Deno.test("invalid — trailing comma in array", () => {
  assertRejects("[1, 2,]");
});

Deno.test("invalid — single quotes", () => {
  assertRejects("'hello'");
});

Deno.test("invalid — unquoted object key", () => {
  assertRejects("{key: 1}");
});

Deno.test("invalid — unterminated string", () => {
  assertRejects('"hello');
});

Deno.test("invalid — unterminated object", () => {
  assertRejects('{"a": 1');
});

Deno.test("invalid — unterminated array", () => {
  assertRejects("[1, 2");
});

Deno.test("invalid — double trailing content", () => {
  assertRejects("1 2");
});

Deno.test("invalid — object trailing content", () => {
  assertRejects('{"a":1} []');
});

Deno.test("invalid — bad escape sequence", () => {
  assertRejects('"\\x41"');
});

Deno.test("invalid — bad unicode escape (short)", () => {
  assertRejects('"\\u00G"');
});

Deno.test("invalid — unescaped control character", () => {
  assertRejects('"hello\x01world"');
});

Deno.test("invalid — only whitespace", () => {
  assertRejects("   \n\t  ");
});

Deno.test("invalid — comment (not valid JSON)", () => {
  assertRejects('{"a": 1} // comment');
});

Deno.test("invalid — number with trailing dot", () => {
  assertRejects("1.");
});

Deno.test("invalid — number starting with dot", () => {
  assertRejects(".5");
});

// =============================================================================
// 10. Performance tests (Deno.bench)
// =============================================================================

// --- Generate synthetic JSON data of approximate size ---
function generateSyntheticJSON(targetBytes: number): string {
  const items: string[] = [];
  let currentSize = 2; // for [ and ]
  let i = 0;
  while (currentSize < targetBytes) {
    const item = `{"id":${i},"name":"item_${i}","value":${Math.random()},"active":${i % 2 === 0},"tags":["a","b","c"],"nested":{"x":${i},"y":${i * 2}}}`;
    items.push(item);
    currentSize += item.length + 1; // +1 for comma
    i++;
  }
  return `[${items.join(",")}]`;
}

const json10KB = generateSyntheticJSON(10_000);
const json100KB = generateSyntheticJSON(100_000);
const json1MB = generateSyntheticJSON(1_000_000);

// -- Baseline: JSON.parse --

Deno.bench("JSON.parse — 10 KB", () => {
  JSON.parse(json10KB);
});

Deno.bench("JSON.parse — 100 KB", () => {
  JSON.parse(json100KB);
});

Deno.bench("JSON.parse — 1 MB", () => {
  JSON.parse(json1MB);
});

// -- GPT parser --

Deno.bench("parseJSON (gpt) — 10 KB", () => {
  parseJSON(json10KB);
});

Deno.bench("parseJSON (gpt) — 100 KB", () => {
  parseJSON(json100KB);
});

Deno.bench("parseJSON (gpt) — 1 MB", () => {
  parseJSON(json1MB);
});
