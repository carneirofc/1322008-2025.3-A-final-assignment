export function parseJSON(input: string): unknown {
  let index = 0;

  const error = (message: string): never => {
    throw new Error(`${message} at position ${index}`);
  };

  const current = (): string | undefined => input[index];

  const skipWhitespace = (): void => {
    while (
      index < input.length &&
      (input[index] === " " ||
        input[index] === "\n" ||
        input[index] === "\r" ||
        input[index] === "\t")
    ) {
      index++;
    }
  };

  const expect = (char: string): void => {
    if (current() !== char) {
      error(`Expected '${char}' but found '${current() ?? "end of input"}'`);
    }
    index++;
  };

  const parseString = (): string => {
    expect('"');
    let result = "";

    while (index < input.length) {
      const char = input[index];

      if (char === '"') {
        index++;
        return result;
      }

      if (char === "\\") {
        index++;
        if (index >= input.length) {
          error("Unterminated escape sequence");
        }

        const escapeChar = input[index];
        switch (escapeChar) {
          case '"':
          case "\\":
          case "/":
            result += escapeChar;
            index++;
            break;
          case "b":
            result += "\b";
            index++;
            break;
          case "f":
            result += "\f";
            index++;
            break;
          case "n":
            result += "\n";
            index++;
            break;
          case "r":
            result += "\r";
            index++;
            break;
          case "t":
            result += "\t";
            index++;
            break;
          case "u": {
            const hex = input.slice(index + 1, index + 5);
            if (hex.length !== 4 || !/^[0-9a-fA-F]{4}$/.test(hex)) {
              error("Invalid unicode escape sequence");
            }
            result += String.fromCharCode(parseInt(hex, 16));
            index += 5;
            break;
          }
          default:
            error(`Invalid escape character '${escapeChar}'`);
        }
        continue;
      }

      if (char < " ") {
        error("Unescaped control character in string");
      }

      result += char;
      index++;
    }

    error("Unterminated string literal");
  };

  const parseNumber = (): number => {
    const start = index;

    if (current() === "-") {
      index++;
    }

    if (current() === "0") {
      index++;
      if (current() !== undefined && /[0-9]/.test(current()!)) {
        error("Invalid number with leading zero");
      }
    } else if (current() !== undefined && /[1-9]/.test(current()!)) {
      while (current() !== undefined && /[0-9]/.test(current()!)) {
        index++;
      }
    } else {
      error("Invalid number");
    }

    if (current() === ".") {
      index++;
      if (current() === undefined || !/[0-9]/.test(current()!)) {
        error("Invalid fractional part in number");
      }
      while (current() !== undefined && /[0-9]/.test(current()!)) {
        index++;
      }
    }

    if (current() === "e" || current() === "E") {
      index++;
      if (current() === "+" || current() === "-") {
        index++;
      }
      if (current() === undefined || !/[0-9]/.test(current()!)) {
        error("Invalid exponent in number");
      }
      while (current() !== undefined && /[0-9]/.test(current()!)) {
        index++;
      }
    }

    const rawNumber = input.slice(start, index);
    const parsed = Number(rawNumber);
    if (!Number.isFinite(parsed)) {
      error("Invalid number value");
    }

    return parsed;
  };

  const parseLiteral = (): boolean | null => {
    if (input.startsWith("true", index)) {
      index += 4;
      return true;
    }
    if (input.startsWith("false", index)) {
      index += 5;
      return false;
    }
    if (input.startsWith("null", index)) {
      index += 4;
      return null;
    }
    error(`Unexpected token '${current() ?? "end of input"}'`);
  };

  const parseArray = (): unknown[] => {
    expect("[");
    skipWhitespace();

    const result: unknown[] = [];
    if (current() === "]") {
      index++;
      return result;
    }

    while (true) {
      skipWhitespace();
      result.push(parseValue());
      skipWhitespace();

      if (current() === ",") {
        index++;
        continue;
      }
      if (current() === "]") {
        index++;
        return result;
      }

      error(`Expected ',' or ']' but found '${current() ?? "end of input"}'`);
    }
  };

  const parseObject = (): Record<string, unknown> => {
    expect("{");
    skipWhitespace();

    const result: Record<string, unknown> = {};
    if (current() === "}") {
      index++;
      return result;
    }

    while (true) {
      skipWhitespace();
      if (current() !== '"') {
        error(`Expected string key but found '${current() ?? "end of input"}'`);
      }

      const key = parseString();
      skipWhitespace();
      expect(":");
      skipWhitespace();
      result[key] = parseValue();
      skipWhitespace();

      if (current() === ",") {
        index++;
        continue;
      }
      if (current() === "}") {
        index++;
        return result;
      }

      error(`Expected ',' or '}' but found '${current() ?? "end of input"}'`);
    }
  };

  const parseValue = (): unknown => {
    skipWhitespace();
    const char = current();

    if (char === '"') {
      return parseString();
    }
    if (char === "{") {
      return parseObject();
    }
    if (char === "[") {
      return parseArray();
    }
    if (char === "-" || (char !== undefined && /[0-9]/.test(char))) {
      return parseNumber();
    }
    if (char === "t" || char === "f" || char === "n") {
      return parseLiteral();
    }

    error(`Unexpected token '${char ?? "end of input"}'`);
  };

  skipWhitespace();
  const value = parseValue();
  skipWhitespace();

  if (index !== input.length) {
    error("Unexpected trailing characters");
  }

  return value;
}
