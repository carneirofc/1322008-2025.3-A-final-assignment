export function parseJSON(input: string): unknown {
  let pos = 0;

  function error(msg: string): never {
    throw new Error(`JSON parse error at position ${pos}: ${msg}`);
  }

  function skipWhitespace(): void {
    while (pos < input.length && (input[pos] === ' ' || input[pos] === '\t' || input[pos] === '\n' || input[pos] === '\r')) {
      pos++;
    }
  }

  function parseValue(): unknown {
    skipWhitespace();
    if (pos >= input.length) error('Unexpected end of input');

    const ch = input[pos];
    if (ch === '"') return parseString();
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === 't') return parseLiteral('true', true);
    if (ch === 'f') return parseLiteral('false', false);
    if (ch === 'n') return parseLiteral('null', null);
    if (ch === '-' || (ch >= '0' && ch <= '9')) return parseNumber();
    error(`Unexpected token '${ch}'`);
  }

  function parseLiteral(literal: string, value: unknown): unknown {
    if (input.slice(pos, pos + literal.length) !== literal) {
      error(`Expected '${literal}'`);
    }
    pos += literal.length;
    return value;
  }

  function parseString(): string {
    if (input[pos] !== '"') error('Expected \'"\'');
    pos++; // consume opening quote
    let result = '';
    while (pos < input.length) {
      const ch = input[pos];
      if (ch === '"') { pos++; return result; }
      if (ch === '\\') {
        pos++;
        if (pos >= input.length) error('Unexpected end of input in string escape');
        const esc = input[pos];
        pos++;
        switch (esc) {
          case '"':  result += '"';  break;
          case '\\': result += '\\'; break;
          case '/':  result += '/';  break;
          case 'b':  result += '\b'; break;
          case 'f':  result += '\f'; break;
          case 'n':  result += '\n'; break;
          case 'r':  result += '\r'; break;
          case 't':  result += '\t'; break;
          case 'u': {
            const hex = input.slice(pos, pos + 4);
            if (!/^[0-9a-fA-F]{4}$/.test(hex)) error(`Invalid unicode escape \\u${hex}`);
            result += String.fromCharCode(parseInt(hex, 16));
            pos += 4;
            break;
          }
          default: error(`Invalid escape sequence '\\${esc}'`);
        }
      } else if (ch.charCodeAt(0) < 0x20) {
        error(`Invalid unescaped control character in string at position ${pos}`);
      } else {
        result += ch;
        pos++;
      }
    }
    error('Unterminated string');
  }

  function parseNumber(): number {
    const start = pos;
    if (input[pos] === '-') pos++;
    if (pos >= input.length) error('Unexpected end of input in number');
    if (input[pos] === '0') {
      pos++;
    } else if (input[pos] >= '1' && input[pos] <= '9') {
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    } else {
      error(`Invalid number character '${input[pos]}'`);
    }
    if (pos < input.length && input[pos] === '.') {
      pos++;
      if (pos >= input.length || input[pos] < '0' || input[pos] > '9') error('Expected digit after decimal point');
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    }
    if (pos < input.length && (input[pos] === 'e' || input[pos] === 'E')) {
      pos++;
      if (pos < input.length && (input[pos] === '+' || input[pos] === '-')) pos++;
      if (pos >= input.length || input[pos] < '0' || input[pos] > '9') error('Expected digit in exponent');
      while (pos < input.length && input[pos] >= '0' && input[pos] <= '9') pos++;
    }
    return Number(input.slice(start, pos));
  }

  function parseArray(): unknown[] {
    pos++; // consume '['
    const arr: unknown[] = [];
    skipWhitespace();
    if (pos < input.length && input[pos] === ']') { pos++; return arr; }
    while (true) {
      arr.push(parseValue());
      skipWhitespace();
      if (pos >= input.length) error('Unterminated array');
      if (input[pos] === ']') { pos++; return arr; }
      if (input[pos] !== ',') error(`Expected ',' or ']' in array, got '${input[pos]}'`);
      pos++; // consume ','
    }
  }

  function parseObject(): Record<string, unknown> {
    pos++; // consume '{'
    const obj: Record<string, unknown> = {};
    skipWhitespace();
    if (pos < input.length && input[pos] === '}') { pos++; return obj; }
    while (true) {
      skipWhitespace();
      if (pos >= input.length || input[pos] !== '"') error('Expected string key in object');
      const key = parseString();
      skipWhitespace();
      if (pos >= input.length || input[pos] !== ':') error(`Expected ':' after key '${key}'`);
      pos++; // consume ':'
      obj[key] = parseValue();
      skipWhitespace();
      if (pos >= input.length) error('Unterminated object');
      if (input[pos] === '}') { pos++; return obj; }
      if (input[pos] !== ',') error(`Expected ',' or '}' in object, got '${input[pos]}'`);
      pos++; // consume ','
    }
  }

  const result = parseValue();
  skipWhitespace();
  if (pos < input.length) error(`Unexpected token '${input[pos]}' after end of value`);
  return result;
}
