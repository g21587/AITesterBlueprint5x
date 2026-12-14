// Word (.docx) export: keeps headings, bullets, numbered lists and tables.
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from "docx";
import { parseMarkdown } from "./markdownBlocks.js";

const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
const LINE = { style: BorderStyle.SINGLE, size: 4, color: "D0D3D9" };

function textRuns(runs, extra = {}) {
  return runs.map((run) => {
    if (run.lineBreak) return new TextRun({ break: 1 });
    const textRun = new TextRun({
      text: run.text,
      bold: run.bold || extra.bold,
      italics: run.italic,
      strike: run.strike,
      font: run.code ? "Consolas" : undefined,
      size: extra.size,
      color: run.link ? "1765BD" : extra.color,
      underline: run.link ? {} : undefined
    });
    return run.link ? new ExternalHyperlink({ link: run.link, children: [textRun] }) : textRun;
  });
}

function tableFor(block, landscape) {
  const size = block.header.length > 6 || landscape ? 17 : 19; // half-points
  const cell = (runs, isHeader) => new TableCell({
    children: [new Paragraph({ children: textRuns(runs, { bold: isHeader, size }) })],
    shading: isHeader ? { type: ShadingType.CLEAR, fill: "F3F4F6", color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 }
  });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: LINE, insideVertical: LINE },
    rows: [
      new TableRow({ tableHeader: true, children: block.header.map((runs) => cell(runs, true)) }),
      ...block.rows.map((row) => new TableRow({ cantSplit: true, children: row.map((runs) => cell(runs, false)) }))
    ]
  });
}

function render(blocks, context) {
  const out = [];
  for (const block of blocks) {
    switch (block.type) {
      case "heading":
        out.push(new Paragraph({ heading: HEADINGS[block.level - 1], children: textRuns(block.runs) }));
        break;
      case "paragraph":
        out.push(new Paragraph({ children: textRuns(block.runs), spacing: { after: 100 } }));
        break;
      case "quote":
        for (const inner of render(block.blocks, context)) out.push(inner);
        break;
      case "code":
        block.text.split("\n").forEach((line) => out.push(new Paragraph({ children: [new TextRun({ text: line, font: "Consolas", size: 18 })] })));
        break;
      case "rule":
        out.push(new Paragraph({ border: { bottom: LINE }, spacing: { after: 160 } }));
        break;
      case "table":
        out.push(tableFor(block, context.landscape), new Paragraph({ spacing: { after: 80 } }));
        break;
      case "list": {
        const level = context.listLevel ?? 0;
        const instance = block.ordered ? (context.counter.value += 1) : undefined;
        block.items.forEach((item) => {
          item.blocks.forEach((inner, index) => {
            if (inner.type === "paragraph" && index === 0) {
              out.push(new Paragraph({
                children: textRuns(inner.runs),
                ...(block.ordered
                  ? { numbering: { reference: "ordered", level, instance } }
                  : { bullet: { level } }),
                spacing: { after: 40 }
              }));
            } else if (inner.type === "list") {
              out.push(...render([inner], { ...context, listLevel: level + 1 }));
            } else {
              out.push(...render([inner], context));
            }
          });
        });
        break;
      }
      default:
        break;
    }
  }
  return out;
}

export async function draftToDocx(result, tab) {
  const landscape = tab.kind === "cases";
  const blocks = parseMarkdown(result.output);
  const exported = new Date().toISOString().slice(0, 10);

  const doc = new Document({
    creator: "Test Plan Studio",
    title: `${result.issue.key} ${tab.name}`,
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 21, color: "2D3038" } },
        heading1: { run: { font: "Calibri", size: 34, bold: true, color: "1B1B1F" }, paragraph: { spacing: { before: 120, after: 160 } } },
        heading2: { run: { font: "Calibri", size: 27, bold: true, color: "1765BD" }, paragraph: { spacing: { before: 320, after: 120 } } },
        heading3: { run: { font: "Calibri", size: 23, bold: true, color: "1B1B1F" }, paragraph: { spacing: { before: 200, after: 80 } } }
      }
    },
    numbering: {
      config: [{
        reference: "ordered",
        levels: [0, 1, 2, 3].map((level) => ({
          level,
          format: LevelFormat.DECIMAL,
          text: `%${level + 1}.`,
          alignment: AlignmentType.START,
          style: { paragraph: { indent: { left: 360 * (level + 2), hanging: 360 } } }
        }))
      }]
    },
    sections: [{
      properties: { page: { size: { orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT }, margin: { top: 1000, bottom: 1000, left: 1000, right: 1000 } } },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "DRAFT — human review required · Page ", size: 16, color: "8A8D95" }),
              new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "8A8D95" })
            ]
          })]
        })
      },
      children: [
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({ text: `Test Plan Studio · ${tab.name} · ${result.issue.key} · Exported ${exported} · `, size: 17, color: "6B6F78" }),
            new ExternalHyperlink({ link: result.issue.url, children: [new TextRun({ text: "Open in Jira", size: 17, color: "1765BD", underline: {} })] })
          ]
        }),
        ...render(blocks, { landscape, counter: { value: 0 } })
      ]
    }]
  });
  return Packer.toBlob(doc);
}
