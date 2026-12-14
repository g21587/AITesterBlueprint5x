// Excel (.xlsx) export.
// Test Cases: a real table, one column per field, plus a "Full draft" sheet.
// Test Plan / Test Strategy: one section per row.
import writeExcelFile from "write-excel-file/browser";
import { blocksToText, findTestCaseTable, parseMarkdown, runsToText, splitSections } from "./markdownBlocks.js";

const HEADER = { fontWeight: "bold", backgroundColor: "#E6F0FC", textColor: "#1B1B1F", borderColor: "#C9CDD4", alignVertical: "center", wrap: true };
const BODY = { borderColor: "#C9CDD4", alignVertical: "top", wrap: true };

// Readable column widths (in characters) for common test case columns.
function widthFor(name) {
  const key = name.toLowerCase();
  if (/^id$|#/.test(key)) return 9;
  if (/priority|type/.test(key)) return 18;
  if (/steps/.test(key)) return 46;
  if (/expected/.test(key)) return 40;
  if (/title|precondition|maps|data/.test(key)) return 30;
  return 24;
}

// "1. Open page 2. Enter email" → one step per line inside the cell.
function stepsOnLines(text) {
  return /^1\.\s/.test(text) ? text.replace(/\s+(?=\d+\.\s)/g, "\n") : text;
}

function sectionRows(blocks, result) {
  const rows = [
    [{ value: "Section", ...HEADER }, { value: "Content", ...HEADER }],
    [{ value: "Ticket", ...BODY, fontWeight: "bold" }, { value: `${result.issue.key}: ${result.issue.summary}`, ...BODY }],
    [{ value: "Source", ...BODY, fontWeight: "bold" }, { value: result.issue.url, ...BODY }]
  ];
  for (const section of splitSections(blocks)) {
    const text = blocksToText(section.blocks);
    if (section.level === 1) {
      rows.push([{ value: "Title", ...BODY, fontWeight: "bold" }, { value: section.title, ...BODY }]);
      if (text) rows.push([{ value: "Overview", ...BODY, fontWeight: "bold" }, { value: text, ...BODY }]);
    } else {
      rows.push([{ value: section.title || "Overview", ...BODY, fontWeight: "bold" }, { value: text || "—", ...BODY }]);
    }
  }
  return rows;
}

const sectionSheet = (name, blocks, result) => ({
  sheet: name,
  data: sectionRows(blocks, result),
  columns: [{ width: 32 }, { width: 110 }],
  stickyRowsCount: 1
});

export async function draftToXlsx(result, tab) {
  const blocks = parseMarkdown(result.output);
  const sheets = [];
  let usedTable = false;

  if (tab.kind === "cases") {
    const table = findTestCaseTable(blocks);
    if (table) {
      const header = table.header.map(runsToText);
      sheets.push({
        sheet: "Test Cases",
        data: [
          header.map((value) => ({ value, ...HEADER })),
          ...table.rows.map((row) => row.map((runs) => ({ value: stepsOnLines(runsToText(runs)) || null, ...BODY })))
        ],
        columns: header.map((name) => ({ width: widthFor(name) })),
        stickyRowsCount: 1,
        // Filter buttons on the header row (the range must be given explicitly).
        autoFilter: { from: { row: 1, column: 1 }, to: { row: table.rows.length + 1, column: header.length } }
      });
      usedTable = true;
    }
    sheets.push(sectionSheet("Full draft", blocks, result));
  } else {
    sheets.push(sectionSheet(tab.name, blocks, result));
  }

  const blob = await writeExcelFile(sheets, { fontFamily: "Calibri", fontSize: 11 }).toBlob();
  return { blob, usedTable };
}
