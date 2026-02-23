# JSON Parser Comparison — LLMs (Deno + TypeScript)

Comparativo de parsers JSON implementados por 3 modelos de IA (Claude Opus 4.6, Claude Sonnet 4.6, GPT 5.3 Codex). Cada modelo gera um módulo TypeScript puro que exporta `parseJSON(input: string): unknown`, sem usar `JSON.parse` nem bibliotecas externas.

## Pré-requisitos

- [Deno](https://deno.land/) ≥ 2.x

```bash
# Instalar Deno (Windows — PowerShell)
irm https://deno.land/install.ps1 | iex

# Ou via Homebrew (macOS/Linux)
brew install deno
```

## Estrutura do Projeto

```
json-parser-cmp/
├── gpt/
│   ├── parser.ts           ← implementação gerada pelo GPT 5.3 Codex
│   └── parser.test.ts      ← testes + benchmarks
├── opus/
│   ├── parser.ts           ← implementação gerada pelo Claude Opus 4.6
│   └── parser.test.ts
├── sonnet/
│   ├── parser.ts           ← implementação gerada pelo Claude Sonnet 4.6
│   └── parser.test.ts
├── fixtures/
│   ├── valid/              ← 8 arquivos JSON válidos (simple, nested, unicode, etc.)
│   └── invalid/            ← 7 arquivos JSON inválidos (trailing comma, single quotes, etc.)
├── deno.json               ← tasks e imports
└── README.md
```

## Setup

Nenhuma instalação de dependências é necessária. Deno resolve os imports automaticamente na primeira execução.

```bash
cd json-parser-cmp
```

## Executar Testes

```bash
# Todos os parsers
deno task test

# Parser específico
deno task test:gpt
deno task test:opus
deno task test:sonnet
```

### O que os testes cobrem

| Categoria | Nº de testes | Descrição |
|---|---|---|
| Primitives | 10 | null, true, false, strings, números, zero |
| Numbers (edge cases) | 7 | Notação científica, max safe integer, negativos |
| Escape sequences | 11 | `\"`, `\\`, `\n`, `\uXXXX`, CJK, mixed |
| Arrays | 5 | Vazio, single, mixed, nested |
| Objects | 5 | Vazio, nested, mixed values |
| Whitespace | 3 | Leading/trailing, tabs, excessive spacing |
| Fixture files (valid) | 8 | Arquivos `.json` comparados com `JSON.parse` nativo |
| Deep nesting | 3 | 10 níveis (fixture), 50 níveis array, 50 níveis object |
| Fixture files (invalid) | 7 | Trailing commas, single quotes, leading zeros, etc. |
| Invalid JSON (inline) | 23 | Bare words, bad escapes, control chars, unterminated, etc. |
| **Total** | **82** | |

## Executar Benchmarks

```bash
# Todos os parsers
deno task bench

# Parser específico
deno task bench:gpt
deno task bench:opus
deno task bench:sonnet
```

Os benchmarks comparam cada parser com `JSON.parse` nativo usando dados sintéticos de 10 KB, 100 KB e 1 MB.

### Exemplo de saída

```
benchmark                     time/iter (avg)    iter/s
JSON.parse — 10 KB                  62.4 µs      16,030
JSON.parse — 100 KB                592.9 µs       1,687
JSON.parse — 1 MB                    5.9 ms         170
parseJSON (gpt) — 10 KB            307.4 µs       3,253
parseJSON (gpt) — 100 KB             3.0 ms         333
parseJSON (gpt) — 1 MB              31.2 ms          32
```

## Tasks Disponíveis

| Task | Comando | Descrição |
|---|---|---|
| `deno task test` | `deno test --allow-read --allow-env --no-check` | Roda todos os testes |
| `deno task test:gpt` | `deno test gpt/parser.test.ts ...` | Testa só o parser GPT |
| `deno task test:opus` | `deno test opus/parser.test.ts ...` | Testa só o parser Opus |
| `deno task test:sonnet` | `deno test sonnet/parser.test.ts ...` | Testa só o parser Sonnet |
| `deno task bench` | `deno bench --allow-read --allow-env --no-check` | Roda todos os benchmarks |
| `deno task bench:gpt` | `deno bench gpt/parser.test.ts ...` | Benchmark só do parser GPT |
| `deno task bench:opus` | `deno bench opus/parser.test.ts ...` | Benchmark só do parser Opus |
| `deno task bench:sonnet` | `deno bench sonnet/parser.test.ts ...` | Benchmark só do parser Sonnet |

## Flags

- `--no-check` — pula type-checking (necessário pois algumas implementações geradas pela IA têm erros de tipo que não afetam a execução)
- `--allow-read` — permite ler os fixture files do disco
- `--allow-env` — evita erros do VS Code debugger bootloader
