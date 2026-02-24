export function parseJSON(input: string): unknown {
  let pos = 0;

  const value = parseValue();
  skipWhitespace();
  if (pos < input.length) {
    throw error("Unexpected content after parsed value");
  }
  return value;

  function error(msg: string): Error {
    return new Error(`${msg} at position ${pos}`);
  }

  function peek(): string {
    return input[pos];
  }

  function advance(): string {
    return input[pos++];
  }

  function expect(ch: string): void {
    if (input[pos] !== ch) {
      throw error(`Expected '${ch}' but got '${input[pos] ?? "end of input"}'`);
    }
    pos++;
  }

  function skipWhitespace(): void {
    while (pos < input.length && " \t\n\r".includes(input[pos])) {
      pos++;
    }
  }

  function parseValue(): unknown {
    skipWhitespace();
    if (pos >= input.length) {
      throw error("Unexpected end of input");
    }
    const ch = peek();
    switch (ch) {
      case '"': return parseString();
      case '{': return parseObject();
      case '[': return parseArray();
      case 't': case 'f': return parseBoolean();
      case 'n': return parseNull();
      default:
        if (ch === '-' || (ch >= '0' && ch <= '9')) {
          return parseNumber();
        }
        throw error(`Unexpected character '${ch}'`);
    }
  }

  function parseString(): string {
    expect('"');
    let result = "";
    while (pos < input.length) {
      const ch = advance();
      if (ch === '"') return result;
      if (ch === '\\') {
        if (pos >= input.length) throw error("Unexpected end of input in string escape");
        const esc = advance();
        switch (esc) {
          case '"':  result += '"'; break;
          case '\\': result += '\\'; break;
          case '/':  result += '/'; break;
          case 'b':  result += '\b'; break;
          case 'f':  result += '\f'; break;
          case 'n':  result += '\n'; break;
          case 'r':  result += '\r'; break;
          case 't':  result += '\t'; break;
          case 'u': {
            const hex = input.slice(pos, pos + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
              throw error(`Invalid unicode escape '\\u${hex}'`);
            }
            const codePoint = parseInt(hex, 16);
            pos += 4;
            // Handle surrogate pairs
            if (codePoint >= 0xD800 && codePoint <= 0xDBFF) {
              if (input[pos] === '\\' && input[pos + 1] === 'u') {
                const hex2 = input.slice(pos + 2, pos + 6);
                if (/^[0-9a-fA-F]{4}$/.test(hex2)) {
                  const low = parseInt(hex2, 16);
                  if (low >= 0xDC00 && low <= 0xDFFF) {
                    pos += 6;
                    result += String.fromCharCode(codePoint, low);
                    break;
                  }
                }
              }
              throw error("Invalid surrogate pair");
            }
            result += String.fromCharCode(codePoint);
            break;
          }
          default:
            throw error(`Invalid escape character '\\${esc}'`);
        }
      } else if (ch.charCodeAt(0) < 0x20) {
        throw error(`Invalid control character in string (code ${ch.charCodeAt(0)})`);
      } else {
        result += ch;
      }
    }
    throw error("Unterminated string");
  }

  function parseNumber(): number {
    const start = pos;

    // optional minus
    if (input[pos] === '-') pos++;

    // integer part
    if (pos >= input.length) throw error("Unexpected end of input in number");
    if (input[pos] === '0') {
      pos++;
      if (pos < input.length && input[pos] >= '0' && input[pos] <= '9') {
        throw error("Leading zeros are not allowed");
      }
    } else if (input[pos] >= '1' && input[pos] <= '9') {
      pos++;
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    } else {
      throw error(`Expected digit but got '${input[pos]}'`);
    }

    // fraction
    if (pos < input.length && input[pos] === '.') {
      pos++;
      if (pos >= input.length || input[pos] < '0' || input[pos] > '9') {
        throw error("Expected digit after decimal point");
      }
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    }

    // exponent
    if (pos < input.length && (input[pos] === 'e' || input[pos] === 'E')) {
      pos++;
      if (pos < input.length && (input[pos] === '+' || input[pos] === '-')) pos++;
      if (pos >= input.length || input[pos] < '0' || input[pos] > '9') {
        throw error("Expected digit in exponent");
      }
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    }

    const num = Number(input.slice(start, pos));
    if (!isFinite(num)) throw error("Number out of range");
    return num;
  }

  function parseBoolean(): boolean {
    if (input.startsWith("true", pos)) {
      pos += 4;
      return true;
    }
    if (input.startsWith("false", pos)) {
      pos += 5;
      return false;
    }
    throw error(`Unexpected token '${input.slice(pos, pos + 5)}'`);
  }

  function parseNull(): null {
    if (input.startsWith("null", pos)) {
      pos += 4;
      return null;
    }
    throw error(`Unexpected token '${input.slice(pos, pos + 4)}'`);
  }

  function parseArray(): unknown[] {
    expect('[');
    skipWhitespace();
    const arr: unknown[] = [];
    if (peek() === ']') {
      pos++;
      return arr;
    }
    arr.push(parseValue());
    skipWhitespace();
    while (peek() === ',') {
      pos++;
      arr.push(parseValue());
      skipWhitespace();
    }
    expect(']');
    return arr;
  }

  function parseObject(): Record<string, unknown> {
    expect('{');
    skipWhitespace();
    const obj: Record<string, unknown> = {};
    if (peek() === '}') {
      pos++;
      return obj;
    }
    skipWhitespace();
    if (peek() !== '"') throw error(`Expected property name but got '${peek() ?? "end of input"}'`);
    let key = parseString();
    skipWhitespace();
    expect(':');
    obj[key] = parseValue();
    skipWhitespace();
    while (peek() === ',') {
      pos++;
      skipWhitespace();
      if (peek() !== '"') throw error(`Expected property name but got '${peek() ?? "end of input"}'`);
      key = parseString();
      skipWhitespace();
      expect(':');
      obj[key] = parseValue();
      skipWhitespace();
    }
    expect('}');
    return obj;
  }
}
