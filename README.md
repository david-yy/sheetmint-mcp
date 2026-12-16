# sheetmint-mcp

[![npm version](https://img.shields.io/npm/v/sheetmint-mcp)](https://www.npmjs.com/package/sheetmint-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.david--yy%2Fsheetmint--mcp-090E1A)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.david-yy%2Fsheetmint-mcp/versions/latest)
[![david-yy/sheetmint-mcp MCP server](https://glama.ai/mcp/servers/david-yy/sheetmint-mcp/badges/score.svg)](https://glama.ai/mcp/servers/david-yy/sheetmint-mcp)

**Zero-dependency MCP server** that gives AI agents (Claude Desktop, Claude Code, Cursor, Windsurf, Antigravity) direct tools to convert **Bank Statements, Invoices, Receipts, Bills of Lading, and PDF tables** into **mathematically reconciled Excel (`.xlsx`), 3-column Accounting CSV, Strict JSON, and clean Markdown**.

- **Works out-of-the-box (Free Trial)**: Includes **3 free pages/day** (max 2 pages/PDF) with zero API key setup.
- **Deterministic Math Audit**: Verifies `Opening Balance + Credits - Debits = Closing Balance` and invoice `Subtotal + Tax = Total`, returning a `RECONCILED` or `DISCREPANCY_DETECTED` audit report.
- **Zero Document Retention**: Uploaded PDFs and images are processed strictly in volatile RAM and discarded immediately—never stored on disk.
- **Direct `.xlsx` Export**: Pass `output_excel_path` to save a styled multi-sheet Excel workbook (`Extracted Data` + `Audit & Reconciliation`) locally.

---

## Quick Start

### Claude Desktop / Cursor / Antigravity (`mcpServers` JSON)

```json
{
  "mcpServers": {
    "sheetmint": {
      "command": "npx",
      "args": ["-y", "sheetmint-mcp"]
    }
  }
}
```

### With a Paid API Key (Up to 25 pages/PDF & 150–1,500 pages)

Get a `$9` never-expiring 150-page pack or monthly API plan at **[sheetmint-app-jcrixttzxa-uc.a.run.app/pricing](https://sheetmint-app-jcrixttzxa-uc.a.run.app/pricing)**:

```json
{
  "mcpServers": {
    "sheetmint": {
      "command": "npx",
      "args": ["-y", "sheetmint-mcp"],
      "env": {
        "SHEETMINT_API_KEY": "sm_live_your_key"
      }
    }
  }
}
```

### Claude Code CLI

```bash
claude mcp add sheetmint -- npx -y sheetmint-mcp
```

---

## Available Tools (5)

| Tool | Best For | Output |
| --- | --- | --- |
| `extract_bank_statement` | Checking, savings & corporate card PDFs | Reconciled JSON, 3-col accounting CSV, optional `.xlsx` |
| `extract_invoice_or_receipt` | Vendor invoices, tax bills & receipt photos | Line items, tax/subtotal audit JSON, optional `.xlsx` |
| `extract_logistics_document` | Bills of Lading, packing lists, customs | Shipper/consignee, HS codes, weights, optional `.xlsx` |
| `extract_pdf_table` | Rent rolls, EOBs, schedules, reports | Columns/rows JSON, optional `.xlsx` |
| `convert_pdf_to_markdown` | Reports & RAG ingestion | Clean GitHub-Flavored Markdown |

---

## Example Prompts

- *"Use `extract_bank_statement` on `./december_statement.pdf`, verify that it reconciles, and save the formatted workbook to `./december_reconciled.xlsx`."*
- *"Parse all line items and check the tax math on `./vendor_invoice.pdf` using `extract_invoice_or_receipt`."*
- *"Convert `./quarterly_report.pdf` into clean Markdown with `convert_pdf_to_markdown`."*

---

## Glama MCP Server Listing

View our server page on Glama: **[glama.ai/mcp/servers/david-yy/sheetmint-mcp](https://glama.ai/mcp/servers/david-yy/sheetmint-mcp)**

On Glama you can:
- Browse the server's 5 tools and inspect its quality score
- Test the server online using Glama's [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Links

- **Live Web App & Converter**: https://sheetmint-app-jcrixttzxa-uc.a.run.app
- **Pricing & API Keys**: https://sheetmint-app-jcrixttzxa-uc.a.run.app/pricing
- **Privacy (Zero Retention)**: https://sheetmint-app-jcrixttzxa-uc.a.run.app/privacy
- **License**: MIT
