// Reads a Markdown draft into simple blocks that the Word, PDF and Excel exporters share.
//
// Block shapes:
//   { type: "heading", level, runs }
//   { type: "paragraph", runs }
//   { type: "list", ordered, start, items: [{ blocks }] }
//   { type: "table", header: [runs], rows: [[runs]] }
//   { type: "quote", blocks }
//   { type: "code", text }
//   { type: "rule" }
// A run is { text, bold?, italic?, code?, link?, strike? } or { lineBreak: true }.

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";

const parser = unified().use(remarkParse).use(remarkGfm);

function inlineRuns(nodes = [], style = {}) {
  const runs = [];
  for (const node of nodes) {
    switch (node.type) {
      case "text":
        runs.push({ text: node.value, ...style });
        break;
      case "strong":
        runs.push(...inlineRuns(node.children, { ...style, bold: true }));
        break;
      case "emphasis":
        runs.push(...inlineRuns(node.children, { ...style, italic: true }));
        break;
      case "delete":
        runs.push(...inlineRuns(node.children, { ...style, strike: true }));
        break;
      case "inlineCode":
        runs.push({ text: node.value, ...style, code: true });
        break;
      case "link":
        runs.push(...inlineRuns(node.children, { ...style, link: node.url }));
        break;
      case "break":
        runs.push({ lineBreak: true });
        break;
      case "html":
        if (/^<br\s*\/?>$/i.test(node.value.trim())) runs.push({ lineBreak: true });
        else runs.push({ text: node.value.replace(/<[^>]*>/g, ""), ...style });
        break;
      default:
        if (node.children) runs.push(...inlineRuns(node.children, style));
        else if (typeof node.value === "string") runs.push({ text: node.value, ...style });
    }
  }
  return runs;
}

function toBlocks(nodes = []) {
  const blocks = [];
  for (const node of nodes) {
    switch (node.type) {
      case "heading":
        blocks.push({ type: "heading", level: node.depth, runs: inlineRuns(node.children) });
        break;
      case "paragraph":
        blocks.push({ type: "paragraph", runs: inlineRuns(node.children) });
        break;
      case "list":
        blocks.push({
          type: "list",
          ordered: Boolean(node.ordered),
          start: node.start ?? 1,
          items: node.children.map((item) => ({ blocks: toBlocks(item.children) }))
        });
        break;
      case "table": {
        const [head, ...body] = node.children;
        const header = head.children.map((cell) => inlineRuns(cell.children));
        const rows = body.map((row) => header.map((_, index) => inlineRuns(row.children[index]?.children)));
        blocks.push({ type: "table", header, rows });
        break;
      }
      case "blockquote":
        blocks.push({ type: "quote", blocks: toBlocks(node.children) });
        break;
      case "code":
        blocks.push({ type: "code", text: node.value });
        break;
      case "thematicBreak":
        blocks.push({ type: "rule" });
        break;
      case "html": {
        const text = node.value.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim();
        if (text) blocks.push({ type: "paragraph", runs: [{ text }] });
        break;
      }
      default:
        if (node.children) blocks.push(...toBlocks(node.children));
    }
  }
  return blocks;
}

export function parseMarkdown(markdown) {
  return toBlocks(parser.parse(markdown).children);
}

export function runsToText(runs = []) {
  return runs.map((run) => (run.lineBreak ? "\n" : run.text)).join("").trim();
}

// Plain text version of blocks, used for Excel cells.
export function blocksToText(blocks, depth = 0) {
  const indent = "  ".repeat(depth);
  const lines = [];
  for (const block of blocks) {
    if (block.type === "heading" || block.type === "paragraph") lines.push(indent + runsToText(block.runs));
    else if (block.type === "code") lines.push(block.text);
    else if (block.type === "quote") lines.push(blocksToText(block.blocks, depth));
    else if (block.type === "list") {
      block.items.forEach((item, index) => {
        const marker = block.ordered ? `${block.start + index}.` : "•";
        const [first, ...rest] = item.blocks;
        const firstText = first && first.type !== "list" ? blocksToText([first], 0) : "";
        lines.push(`${indent}${marker} ${firstText}`.trimEnd());
        const remaining = first && first.type === "list" ? item.blocks : rest;
        if (remaining.length) lines.push(blocksToText(remaining, depth + 1));
      });
    } else if (block.type === "table") {
      lines.push(indent + block.header.map(runsToText).join(" | "));
      block.rows.forEach((row) => lines.push(indent + row.map(runsToText).join(" | ")));
    }
  }
  return lines.filter((line) => line !== "").join("\n");
}

// Splits blocks into sections at level 1–2 headings: [{ title, blocks }].
export function splitSections(blocks) {
  const sections = [];
  let current = { title: "", blocks: [] };
  for (const block of blocks) {
    if (block.type === "heading" && block.level <= 2) {
      if (current.title || current.blocks.length) sections.push(current);
      current = { title: runsToText(block.runs), level: block.level, blocks: [] };
    } else {
      current.blocks.push(block);
    }
  }
  if (current.title || current.blocks.length) sections.push(current);
  return sections;
}

// The test case table: under a "Test Cases" heading, or the first table with ID + Title columns.
export function findTestCaseTable(blocks) {
  let heading = "";
  let fallback = null;
  for (const block of blocks) {
    if (block.type === "heading") heading = runsToText(block.runs);
    if (block.type !== "table") continue;
    const names = block.header.map(runsToText);
    const looksLikeCases = /^id$/i.test(names[0] || "") && names.some((name) => /title/i.test(name));
    if (!looksLikeCases) continue;
    if (/test cases/i.test(heading)) return block;
    fallback ??= block;
  }
  return fallback;
}
