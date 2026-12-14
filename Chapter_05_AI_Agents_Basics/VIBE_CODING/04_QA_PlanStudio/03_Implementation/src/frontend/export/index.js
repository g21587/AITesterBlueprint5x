// Copy and Export for a generated draft. Everything runs in the browser, so it also works on Vercel.
// The Word, Excel and PDF builders are loaded only when first used, to keep the page fast.

export const EXPORT_FORMATS = [
  { id: "md", label: "Markdown", extension: ".md" },
  { id: "docx", label: "Word", extension: ".docx" },
  { id: "xlsx", label: "Excel", extension: ".xlsx" },
  { id: "pdf", label: "PDF", extension: ".pdf" }
];

export async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for browsers that block the Clipboard API.
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.appendChild(box);
  box.select();
  const ok = document.execCommand("copy");
  box.remove();
  if (!ok) throw new Error("Copy is not allowed in this browser.");
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Builds and downloads one format. Returns a note for the user, or "".
export async function exportDraft(formatId, result, tab) {
  const baseName = `${result.issue.key}_${tab.name.replace(/\s+/g, "_")}`;
  switch (formatId) {
    case "md":
      downloadBlob(`${baseName}.md`, new Blob([`${result.output}\n`], { type: "text/markdown;charset=utf-8" }));
      return "";
    case "docx": {
      const { draftToDocx } = await import("./toDocx.js");
      downloadBlob(`${baseName}.docx`, await draftToDocx(result, tab));
      return "";
    }
    case "xlsx": {
      const { draftToXlsx } = await import("./toXlsx.js");
      const { blob, usedTable } = await draftToXlsx(result, tab);
      downloadBlob(`${baseName}.xlsx`, blob);
      return tab.kind === "cases" && !usedTable
        ? "No test case table was found in this draft, so the Excel file lists it one section per row."
        : "";
    }
    case "pdf": {
      const { draftToPdf } = await import("./toPdf.js");
      downloadBlob(`${baseName}.pdf`, await draftToPdf(result, tab));
      return "";
    }
    default:
      throw new Error("Unknown export format.");
  }
}
