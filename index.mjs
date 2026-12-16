#!/usr/bin/env node
/**
 * SheetMint MCP Server (zero external dependencies, stdio JSON-RPC 2.0).
 * Works out-of-the-box against https://sheetmint-app-jcrixttzxa-uc.a.run.app
 * (3 free pages/day; set SHEETMINT_API_KEY for 150-1,500 page plans).
 */

import fs from "node:fs/promises";
import path from "node:path";
import readline from "node:readline";

const DEFAULT_API_URL = "https://sheetmint-app-jcrixttzxa-uc.a.run.app";
const API_URL = (process.env.SHEETMINT_API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
const API_KEY = (process.env.SHEETMINT_API_KEY || "").trim();

const TOOL_SPECS = [
  {
    name: "extract_bank_statement",
    endpoint: "/api/v1/extract/bank-statement",
    docType: "bank_statement",
    supportsExcel: true,
    description:
      "Extract transactions, opening/closing balances, and a deterministic mathematical reconciliation proof from a local bank or credit card statement PDF/image. Optionally writes a formatted multi-sheet .xlsx workbook.",
  },
  {
    name: "extract_invoice_or_receipt",
    endpoint: "/api/v1/extract/invoice",
    docType: "invoice",
    supportsExcel: true,
    description:
      "Extract vendor metadata, tax/subtotal math audit, and line items from a local invoice or receipt PDF/image. Optionally writes a formatted multi-sheet .xlsx workbook.",
  },
  {
    name: "extract_logistics_document",
    endpoint: "/api/v1/extract/logistics",
    docType: "logistics",
    supportsExcel: true,
    description:
      "Extract shipper, consignee, HS codes, weights, and cargo rows from a Bill of Lading, Packing List, or Commercial Customs Invoice PDF/image.",
  },
  {
    name: "extract_pdf_table",
    endpoint: "/api/v1/extract/table",
    docType: "generic_table",
    supportsExcel: true,
    description:
      "Extract tabular data from any multi-page PDF (rent rolls, EOBs, schedules, reports) into structured JSON, CSV, and optional .xlsx.",
  },
  {
    name: "convert_pdf_to_markdown",
    endpoint: "/api/v1/convert/pdf-to-markdown",
    docType: "markdown",
    supportsExcel: false,
    description:
      "Convert a local PDF or document image into clean GitHub-Flavored Markdown for LLM/RAG workflows.",
  },
];

const TOOLS = TOOL_SPECS.map((t) => {
  const properties = {
    file_path: {
      type: "string",
      description: "Absolute or relative path to the local PDF, PNG, JPEG, or WEBP file.",
    },
  };
  if (t.supportsExcel) {
    properties.output_excel_path = {
      type: "string",
      description: "Optional local path (e.g. ./output.xlsx) to save a formatted multi-sheet Excel workbook.",
    };
  }
  return {
    name: t.name,
    description: t.description,
    inputSchema: {
      type: "object",
      properties,
      required: ["file_path"],
    },
  };
});

const TOOL_BY_NAME = Object.fromEntries(TOOL_SPECS.map((t) => [t.name, t]));

function guessMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  return "application/octet-stream";
}

async function callSheetMint(endpoint, filePath) {
  const resolved = path.resolve(filePath);
  const bytes = await fs.readFile(resolved);
  const mime = guessMime(resolved);
  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mime }), path.basename(resolved));

  const headers = {};
  if (API_KEY) headers["Authorization"] = `Bearer ${API_KEY}`;

  const resp = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers,
    body: form,
  });

  const text = await resp.text();
  if (!resp.ok) {
    const plgHint =
      resp.status === 402 || resp.status === 429
        ? ` Upgrade for 150 never-expiring pages ($9) or monthly API plans at ${DEFAULT_API_URL}/pricing and set SHEETMINT_API_KEY.`
        : "";
    throw new Error(`SheetMint API error (${resp.status}): ${text}${plgHint}`);
  }
  return JSON.parse(text);
}

async function exportExcelToFile(docType, data, reconciliation, outputExcelPath) {
  const resolvedOut = path.resolve(outputExcelPath);
  const resp = await fetch(`${API_URL}/api/v1/export/xlsx`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ doc_type: docType, data, reconciliation }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`SheetMint Excel export error (${resp.status}): ${errText}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  await fs.mkdir(path.dirname(resolvedOut), { recursive: true });
  await fs.writeFile(resolvedOut, buf);
  return resolvedOut;
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleRequest(req) {
  const { id, method, params } = req;

  if (method === "initialize") {
    return send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "sheetmint-mcp", version: "1.0.1" },
      },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    if (id !== undefined) send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const spec = TOOL_BY_NAME[toolName];
    if (!spec) {
      return send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      });
    }

    const filePath = params?.arguments?.file_path;
    const outputExcelPath = params?.arguments?.output_excel_path;
    if (!filePath) {
      return send({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: "Missing required argument: file_path" }] },
      });
    }

    try {
      const payload = await callSheetMint(spec.endpoint, filePath);
      if (toolName === "convert_pdf_to_markdown") {
        return send({
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: payload.markdown }] },
        });
      }

      let savedExcelPath = null;
      if (spec.supportsExcel && outputExcelPath) {
        savedExcelPath = await exportExcelToFile(
          payload.doc_type || spec.docType,
          payload.data,
          payload.reconciliation,
          outputExcelPath
        );
      }

      const resultObj = {
        reconciliation: payload.reconciliation,
        data: payload.data,
        csv_accounting_3col: payload.csv_accounting_3col,
        usage: payload.usage,
      };
      if (savedExcelPath) resultObj.saved_excel_path = savedExcelPath;

      return send({
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(resultObj, null, 2) }] },
      });
    } catch (err) {
      return send({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: err.message || String(err) }] },
      });
    }
  }

  if (id !== undefined) {
    send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    void handleRequest(req);
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
  }
});
