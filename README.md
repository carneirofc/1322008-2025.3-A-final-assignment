# 1322008-2025.3-A - Trabalho Final: IA na Engenharia de Software

Repositório do trabalho final da disciplina **1322008-2025.3-A - INTELIGÊNCIA ARTIFICIAL NA ENGENHARIA DE SOFTWARE - DEPTO - CIÊNCIA DA COMPUTAÇÃO** — UFJF.

**Repositório:** <https://github.com/carneirofc/1322008-2025.3-A-final-assignment.git>

**Autor:** Claudio Ferreira Carneiro

## Sobre

Este trabalho consiste em um relatório técnico-científico que analisa, de forma crítica e experimental, o uso de LLMs (Large Language Models) na etapa de codificação do ciclo de vida de desenvolvimento de software. O experimento central compara três modelos de IA — **Claude Opus 4.6**, **Claude Sonnet 4.6** e **GPT 5.3 Codex** — na tarefa de gerar um parser JSON completo em TypeScript puro, sem uso de `JSON.parse` ou bibliotecas externas.

## Estrutura do Repositório

```
├── enunciado-do-trabalho.md      ← Enunciado / diretrizes do trabalho
├── json-parser-cmp/              ← Experimento prático (código)
│   ├── gpt/parser.ts             ← Parser gerado pelo GPT 5.3 Codex
│   ├── opus/parser.ts            ← Parser gerado pelo Claude Opus 4.6
│   ├── sonnet/parser.ts          ← Parser gerado pelo Claude Sonnet 4.6
│   ├── fixtures/                 ← Fixtures de teste (válidos + inválidos)
│   ├── parser.test.ts            ← Suíte de testes e benchmarks (Deno)
│   └── deno.json                 ← Configuração do Deno
```

## Como Usar

### Executar os testes do experimento

Requer [Deno](https://deno.land/) ≥ 2.x.

```bash
cd json-parser-cmp
deno task test
```

### Gerar o PDF do relatório

Requer [Pandoc](https://pandoc.org/) e [MiKTeX](https://miktex.org/) (XeLaTeX).

```powershell
cd docs
.\render-pdf.ps1
```

## Licença

Trabalho acadêmico — uso exclusivamente educacional.
