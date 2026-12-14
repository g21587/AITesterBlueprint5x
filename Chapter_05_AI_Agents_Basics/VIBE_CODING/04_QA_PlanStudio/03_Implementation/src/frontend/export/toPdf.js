// PDF export: keeps headings, bullets, numbered lists and tables (real text, not a screenshot).
import pdfMake from "pdfmake/build/pdfmake";
import vfs from "pdfmake/build/vfs_fonts";
import { parseMarkdown, runsToText } from "./markdownBlocks.js";

pdfMake.addVirtualFileSystem(vfs);

const LINE_COLOR = "#d0d3d9";

// The built-in PDF font has no emoji, so swap the common ones for words.
function pdfSafe(text) {
  return text
    .replace(/⚠️?/g, "Warning")
    .replace(/❌|✖️?/g, "Missing")
    .replace(/✅|✔️?|✓/g, "OK")
    .replace(/️/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "");
}

function textRuns(runs) {
  return runs.map((run) => {
    if (run.lineBreak) return { text: "\n" };
    return {
      text: pdfSafe(run.text),
      bold: run.bold || undefined,
      italics: run.italic || undefined,
      decoration: run.strike ? "lineThrough" : run.link ? "underline" : undefined,
      link: run.link,
      color: run.link ? "#1765bd" : undefined,
      background: run.code ? "#f2f3f5" : undefined
    };
  });
}

// Short columns (IDs, priorities) take only the room they need; the rest share the width.
function columnWidths(block) {
  return block.header.map((head, index) => {
    const longest = Math.max(...[head, ...block.rows.map((row) => row[index])].map((runs) => runsToText(runs ?? []).length));
    return longest <= 14 ? "auto" : "*";
  });
}

function tableFor(block) {
  const columns = block.header.length;
  const fontSize = columns > 6 ? 7.5 : 9;
  return {
    table: {
      headerRows: 1,
      keepWithHeaderRows: 1,
      dontBreakRows: true,
      widths: columnWidths(block),
      body: [
        block.header.map((runs) => ({ text: textRuns(runs), bold: true, fillColor: "#f3f4f6", fontSize })),
        ...block.rows.map((row) => row.map((runs) => ({ text: textRuns(runs), fontSize })))
      ]
    },
    layout: {
      hLineWidth: () => 0.6,
      vLineWidth: () => 0.6,
      hLineColor: () => LINE_COLOR,
      vLineColor: () => LINE_COLOR,
      paddingLeft: () => 5,
      paddingRight: () => 5,
      paddingTop: () => 4,
      paddingBottom: () => 4
    },
    margin: [0, 4, 0, 10]
  };
}

function render(blocks) {
  const out = [];
  for (const block of blocks) {
    switch (block.type) {
      case "heading":
        out.push({ text: textRuns(block.runs), style: `h${Math.min(block.level, 3)}`, headlineLevel: block.level });
        break;
      case "paragraph":
        out.push({ text: textRuns(block.runs), margin: [0, 0, 0, 6] });
        break;
      case "quote":
        out.push({
          table: { widths: ["*"], body: [[{ stack: render(block.blocks), fillColor: "#f5f9ff" }]] },
          layout: { hLineWidth: () => 0, vLineWidth: (i) => (i === 0 ? 2.5 : 0), vLineColor: () => "#1f78dc", paddingLeft: () => 10, paddingTop: () => 6, paddingBottom: () => 2 },
          margin: [0, 2, 0, 10]
        });
        break;
      case "code":
        out.push({ text: block.text, fontSize: 8.5, background: "#f6f7f9", margin: [0, 0, 0, 8], preserveLeadingSpaces: true });
        break;
      case "rule":
        out.push({ canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.6, lineColor: LINE_COLOR }], margin: [0, 6, 0, 10] });
        break;
      case "table":
        out.push(tableFor(block));
        break;
      case "list": {
        const items = block.items.map((item) => {
          const stack = render(item.blocks).map((part) => ({ ...part, margin: [0, 0, 0, 2] }));
          return stack.length === 1 ? stack[0] : { stack };
        });
        out.push(block.ordered
          ? { ol: items, start: block.start, margin: [0, 0, 0, 8], markerColor: "#1765bd" }
          : { ul: items, margin: [0, 0, 0, 8], markerColor: "#1f78dc" });
        break;
      }
      default:
        break;
    }
  }
  return out;
}

export async function draftToPdf(result, tab) {
  const landscape = tab.kind === "cases";
  const exported = new Date().toISOString().slice(0, 10);
  const definition = {
    info: { title: `${result.issue.key} ${tab.name}`, creator: "Test Plan Studio" },
    pageSize: "A4",
    pageOrientation: landscape ? "landscape" : "portrait",
    pageMargins: [40, 46, 40, 46],
    defaultStyle: { font: "Roboto", fontSize: 10, lineHeight: 1.25, color: "#2d3038" },
    styles: {
      h1: { fontSize: 17, bold: true, color: "#1b1b1f", margin: [0, 4, 0, 10] },
      h2: { fontSize: 13, bold: true, color: "#1765bd", margin: [0, 14, 0, 6] },
      h3: { fontSize: 11, bold: true, color: "#1b1b1f", margin: [0, 10, 0, 4] }
    },
    // Never leave a heading alone at the bottom of a page.
    pageBreakBefore: (node, nodesAfter) => Boolean(node.headlineLevel) && nodesAfter.length === 0,
    footer: (page, pages) => ({
      text: `DRAFT — human review required · Page ${page} of ${pages}`,
      alignment: "center",
      fontSize: 8,
      color: "#8a8d95",
      margin: [0, 16, 0, 0]
    }),
    content: [
      {
        text: [
          `Test Plan Studio · ${tab.name} · ${result.issue.key} · Exported ${exported} · `,
          { text: "Open in Jira", link: result.issue.url, color: "#1765bd", decoration: "underline" }
        ],
        fontSize: 8.5,
        color: "#6b6f78",
        margin: [0, 0, 0, 12]
      },
      ...render(parseMarkdown(result.output))
    ]
  };
  return pdfMake.createPdf(definition).getBlob();
}
