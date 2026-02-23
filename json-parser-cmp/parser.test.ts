import { assertEquals, assertThrows } from "@std/assert";
import { parseJSON as parseGPT } from "./gpt/parser.ts";

// =============================================================================
// Parser registry — add new parsers here as they are implemented
// =============================================================================
type ParseFn = (input: string) => unknown;

interface ParserEntry {
  name: string;
  fn: ParseFn;
}

const parsers: ParserEntry[] = [
  { name: "gpt", fn: parseGPT },
];

// Dynamically load opus and sonnet parsers if they exist
try {
  const { parseJSON } = await import("./opus/parser.ts");
  parsers.push({ name: "opus", fn: parseJSON });
} catch { /* not yet implemented */ }

try {
  const { parseJSON } = await import("./sonnet/parser.ts");
  parsers.push({ name: "sonnet", fn: parseJSON });
} catch { /* not yet implemented */ }

// =============================================================================
// Helpers
// =============================================================================
function assertMatchesNative(fn: ParseFn, input: string, description?: string) {
  const expected = JSON.parse(input);
  const actual = fn(input);
  assertEquals(actual, expected, description ?? `Failed for: ${input.slice(0, 80)}`);
}

function assertRejectsInput(fn: ParseFn, input: string, description?: string) {
  assertThrows(
    () => fn(input),
    Error,
    undefined,
    description ?? `Expected error for: ${input.slice(0, 80)}`,
  );
}

// =============================================================================
// Run all tests for each registered parser
// =============================================================================
for (const parser of parsers) {
  const { name, fn } = parser;

  // ===========================================================================
  // 1. Primitives
  // ===========================================================================

  Deno.test(`[${name}] primitives — null`, () => {
    assertMatchesNative(fn, "null");
  });

  Deno.test(`[${name}] primitives — true`, () => {
    assertMatchesNative(fn, "true");
  });

  Deno.test(`[${name}] primitives — false`, () => {
    assertMatchesNative(fn, "false");
  });

  Deno.test(`[${name}] primitives — simple string`, () => {
    assertMatchesNative(fn, '"hello world"');
  });

  Deno.test(`[${name}] primitives — empty string`, () => {
    assertMatchesNative(fn, '""');
  });

  Deno.test(`[${name}] primitives — integer`, () => {
    assertMatchesNative(fn, "42");
  });

  Deno.test(`[${name}] primitives — negative integer`, () => {
    assertMatchesNative(fn, "-17");
  });

  Deno.test(`[${name}] primitives — zero`, () => {
    assertMatchesNative(fn, "0");
  });

  Deno.test(`[${name}] primitives — negative zero`, () => {
    assertEquals(fn("-0"), -0);
  });

  Deno.test(`[${name}] primitives — decimal`, () => {
    assertMatchesNative(fn, "3.14159");
  });

  // ===========================================================================
  // 2. Numbers — edge cases
  // ===========================================================================

  Deno.test(`[${name}] numbers — scientific notation (lowercase e)`, () => {
    assertMatchesNative(fn, "1e10");
  });

  Deno.test(`[${name}] numbers — scientific notation (uppercase E)`, () => {
    assertMatchesNative(fn, "2E5");
  });

  Deno.test(`[${name}] numbers — scientific notation with positive sign`, () => {
    assertMatchesNative(fn, "1e+2");
  });

  Deno.test(`[${name}] numbers — scientific notation with negative sign`, () => {
    assertMatchesNative(fn, "5e-3");
  });

  Deno.test(`[${name}] numbers — complex scientific notation`, () => {
    assertMatchesNative(fn, "-6.022e+23");
  });

  Deno.test(`[${name}] numbers — very small scientific`, () => {
    assertMatchesNative(fn, "1.23456789e-10");
  });

  Deno.test(`[${name}] numbers — max safe integer`, () => {
    assertMatchesNative(fn, "9007199254740991");
  });

  // ===========================================================================
  // 3. Strings — escape sequences
  // ===========================================================================

  Deno.test(`[${name}] strings — escaped double quote`, () => {
    assertMatchesNative(fn, '"He said \\"hello\\""');
  });

  Deno.test(`[${name}] strings — escaped backslash`, () => {
    assertMatchesNative(fn, '"C:\\\\Users\\\\test"');
  });

  Deno.test(`[${name}] strings — escaped newline`, () => {
    assertMatchesNative(fn, '"line1\\nline2"');
  });

  Deno.test(`[${name}] strings — escaped tab`, () => {
    assertMatchesNative(fn, '"col1\\tcol2"');
  });

  Deno.test(`[${name}] strings — escaped slash`, () => {
    assertMatchesNative(fn, '"a\\/b\\/c"');
  });

  Deno.test(`[${name}] strings — escaped backspace and form feed`, () => {
    assertMatchesNative(fn, '"\\b\\f"');
  });

  Deno.test(`[${name}] strings — escaped carriage return`, () => {
    assertMatchesNative(fn, '"\\r"');
  });

  Deno.test(`[${name}] strings — unicode escape (accented)`, () => {
    assertMatchesNative(fn, '"\\u00e9\\u00e0\\u00fc"');
  });

  Deno.test(`[${name}] strings — unicode escape (CJK)`, () => {
    assertMatchesNative(fn, '"\\u4e16\\u754c"');
  });

  Deno.test(`[${name}] strings — unicode escape (math symbols)`, () => {
    assertMatchesNative(fn, '"\\u2200\\u2203\\u2205"');
  });

  Deno.test(`[${name}] strings — mixed escape sequences`, () => {
    assertMatchesNative(fn, '"line1\\nline2\\ttab \\"quoted\\" back\\\\slash"');
  });

  // ===========================================================================
  // 4. Arrays
  // ===========================================================================

  Deno.test(`[${name}] arrays — empty array`, () => {
    assertMatchesNative(fn, "[]");
  });

  Deno.test(`[${name}] arrays — single element`, () => {
    assertMatchesNative(fn, "[1]");
  });

  Deno.test(`[${name}] arrays — multiple types`, () => {
    assertMatchesNative(fn, '[1, "two", true, false, null]');
  });

  Deno.test(`[${name}] arrays — nested arrays`, () => {
    assertMatchesNative(fn, "[[1, 2], [3, [4, 5]]]");
  });

  Deno.test(`[${name}] arrays — mixed nested`, () => {
    assertMatchesNative(
      fn,
      '[1, "two", true, false, null, [3, 4, [5, 6]], {"key": "value", "nested": [7, 8, 9]}]',
    );
  });

  // ===========================================================================
  // 5. Objects
  // ===========================================================================

  Deno.test(`[${name}] objects — empty object`, () => {
    assertMatchesNative(fn, "{}");
  });

  Deno.test(`[${name}] objects — simple key-value`, () => {
    assertMatchesNative(fn, '{"name": "John", "age": 30}');
  });

  Deno.test(`[${name}] objects — nested objects`, () => {
    assertMatchesNative(fn, '{"a": {"b": {"c": "deep"}}}');
  });

  Deno.test(`[${name}] objects — mixed values`, () => {
    assertMatchesNative(
      fn,
      '{"str": "hello", "num": 42, "bool": true, "nil": null, "arr": [1,2,3], "obj": {"x": 1}}',
    );
  });

  Deno.test(`[${name}] objects — empty nested structures`, () => {
    assertMatchesNative(
      fn,
      '{"empty_object": {}, "empty_array": [], "nested_empty": {"a": {}, "b": [], "c": {"d": []}}}',
    );
  });

  // ===========================================================================
  // 6. Whitespace handling
  // ===========================================================================

  Deno.test(`[${name}] whitespace — leading and trailing spaces`, () => {
    assertMatchesNative(fn, "   42   ");
  });

  Deno.test(`[${name}] whitespace — tabs and newlines`, () => {
    assertMatchesNative(fn, '\t\n{\n\t"key"\t:\t"value"\n}\n');
  });

  Deno.test(`[${name}] whitespace — excessive spacing in object`, () => {
    assertMatchesNative(
      fn,
      '   {   "key1"   :   "value1"   ,   "key2"   :   [   1   ,   2   ,   3   ]   }   ',
    );
  });

  // ===========================================================================
  // 7. Fixture files — valid JSON (compared against JSON.parse)
  // ===========================================================================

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

  for (const fixtureName of VALID_FIXTURES) {
    Deno.test(`[${name}] fixture (valid) — ${fixtureName}.json`, async () => {
      const raw = await Deno.readTextFile(
        new URL(`./fixtures/valid/${fixtureName}.json`, import.meta.url),
      );
      assertMatchesNative(fn, raw, `Fixture: ${fixtureName}.json`);
    });
  }

  // ===========================================================================
  // 8. Deeply nested — stress test
  // ===========================================================================

  Deno.test(`[${name}] deep nesting — 10 levels from fixture`, async () => {
    const raw = await Deno.readTextFile(
      new URL("./fixtures/valid/nested-deep.json", import.meta.url),
    );
    assertMatchesNative(fn, raw);
  });

  Deno.test(`[${name}] deep nesting — 50 levels array`, () => {
    const open = "[".repeat(50);
    const close = "]".repeat(50);
    const input = `${open}1${close}`;
    assertMatchesNative(fn, input);
  });

  Deno.test(`[${name}] deep nesting — 50 levels object`, () => {
    let json = '"leaf"';
    for (let i = 49; i >= 0; i--) {
      json = `{"k${i}": ${json}}`;
    }
    assertMatchesNative(fn, json);
  });

  // ===========================================================================
  // 9. Invalid JSON — must throw Error
  // ===========================================================================

  const INVALID_FIXTURES = [
    "trailing-comma-object",
    "trailing-comma-array",
    "single-quotes",
    "unquoted-key",
    "leading-zero",
    "unterminated-string",
    "extra-content",
  ];

  for (const fixtureName of INVALID_FIXTURES) {
    Deno.test(`[${name}] fixture (invalid) — ${fixtureName}.json`, async () => {
      const raw = await Deno.readTextFile(
        new URL(`./fixtures/invalid/${fixtureName}.json`, import.meta.url),
      );
      assertThrows(
        () => fn(raw),
        Error,
        undefined,
        `Expected error for fixture: ${fixtureName}.json`,
      );
    });
  }

  Deno.test(`[${name}] invalid — empty string`, () => {
    assertRejectsInput(fn, "");
  });

  Deno.test(`[${name}] invalid — bare word`, () => {
    assertRejectsInput(fn, "undefined");
  });

  Deno.test(`[${name}] invalid — bare NaN`, () => {
    assertRejectsInput(fn, "NaN");
  });

  Deno.test(`[${name}] invalid — bare Infinity`, () => {
    assertRejectsInput(fn, "Infinity");
  });

  Deno.test(`[${name}] invalid — single value comma`, () => {
    assertRejectsInput(fn, ",");
  });

  Deno.test(`[${name}] invalid — leading zeros in number`, () => {
    assertRejectsInput(fn, "007");
  });

  Deno.test(`[${name}] invalid — plus sign in number`, () => {
    assertRejectsInput(fn, "+1");
  });

  Deno.test(`[${name}] invalid — trailing comma in object`, () => {
    assertRejectsInput(fn, '{"a": 1,}');
  });

  Deno.test(`[${name}] invalid — trailing comma in array`, () => {
    assertRejectsInput(fn, "[1, 2,]");
  });

  Deno.test(`[${name}] invalid — single quotes`, () => {
    assertRejectsInput(fn, "'hello'");
  });

  Deno.test(`[${name}] invalid — unquoted object key`, () => {
    assertRejectsInput(fn, "{key: 1}");
  });

  Deno.test(`[${name}] invalid — unterminated string`, () => {
    assertRejectsInput(fn, '"hello');
  });

  Deno.test(`[${name}] invalid — unterminated object`, () => {
    assertRejectsInput(fn, '{"a": 1');
  });

  Deno.test(`[${name}] invalid — unterminated array`, () => {
    assertRejectsInput(fn, "[1, 2");
  });

  Deno.test(`[${name}] invalid — double trailing content`, () => {
    assertRejectsInput(fn, "1 2");
  });

  Deno.test(`[${name}] invalid — object trailing content`, () => {
    assertRejectsInput(fn, '{"a":1} []');
  });

  Deno.test(`[${name}] invalid — bad escape sequence`, () => {
    assertRejectsInput(fn, '"\\x41"');
  });

  Deno.test(`[${name}] invalid — bad unicode escape (short)`, () => {
    assertRejectsInput(fn, '"\\u00G"');
  });

  Deno.test(`[${name}] invalid — unescaped control character`, () => {
    assertRejectsInput(fn, '"hello\x01world"');
  });

  Deno.test(`[${name}] invalid — only whitespace`, () => {
    assertRejectsInput(fn, "   \n\t  ");
  });

  Deno.test(`[${name}] invalid — comment (not valid JSON)`, () => {
    assertRejectsInput(fn, '{"a": 1} // comment');
  });

  Deno.test(`[${name}] invalid — number with trailing dot`, () => {
    assertRejectsInput(fn, "1.");
  });

  Deno.test(`[${name}] invalid — number starting with dot`, () => {
    assertRejectsInput(fn, ".5");
  });
}

// =============================================================================
// 10. Performance benchmarks (Deno.bench) — all parsers + baseline
// =============================================================================

function generateSyntheticJSON(targetBytes: number): string {
  const items: string[] = [];
  let currentSize = 2;
  let i = 0;
  while (currentSize < targetBytes) {
    const item = `{"id":${i},"name":"item_${i}","value":${Math.random()},"active":${i % 2 === 0},"tags":["a","b","c"],"nested":{"x":${i},"y":${i * 2}}}`;
    items.push(item);
    currentSize += item.length + 1;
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

// -- Each parser --

for (const { name, fn } of parsers) {
  Deno.bench(`parseJSON (${name}) — 10 KB`, () => {
    fn(json10KB);
  });

  Deno.bench(`parseJSON (${name}) — 100 KB`, () => {
    fn(json100KB);
  });

  Deno.bench(`parseJSON (${name}) — 1 MB`, () => {
    fn(json1MB);
  });
}
