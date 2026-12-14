# Test Plan Studio — app

Small React app with three tabs: **Test Plan**, **Test Strategy**, and **Test Cases**. Each tab takes a Jira issue key, retrieves the issue (read-only), and drafts a document from its template. All output is a draft that requires QA review.

## Run

Requires Node.js 20 or newer. From this folder:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. The backend reads `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_TOKEN`, `GROQ_API_KEY`, and `OLLAMA_BASE_URL` from the repository-root `.env`; keep this file private. Set `OLLAMA_BASE_URL=http://localhost:11434` to use local Ollama.

For production, run `npm run build` then `npm start`; the app is served at http://127.0.0.1:3001.

## Use

1. Nothing to set up on a new device: the app starts with **Groq · `openai/gpt-oss-20b`** (backup: `openai/gpt-oss-120b`, then the first available Groq model). To change it, open **Settings**, choose Groq or Ollama, and select a model; that choice is saved in this browser and used next time. If the saved choice stops working (for example Ollama is not running), the app falls back to the Groq default. Pressing a Create button before a model is picked picks one first. Speech and safety models are hidden from the list.
2. Pick a tab, enter an issue key (for example `KAN-1`), and press the button.
3. Read the draft. Use **Open in Jira** to check the source.
4. **Copy** puts the full draft (Markdown) on the clipboard. **Export** opens a menu: Markdown (`.md`), Word (`.docx`), Excel (`.xlsx`), or PDF (`.pdf`), named like `KAN-1_Test_Plan.docx`.
   - Word and PDF keep headings, bullets, numbered lists and tables. Test Cases use landscape pages.
   - Excel: Test Cases become a real table (one column per field, filter buttons, frozen header) plus a "Full draft" sheet; Test Plan and Test Strategy are one section per row.

All files are built in the browser (`src/frontend/export/`), so Export works the same locally and on Vercel. The Word, Excel and PDF builders load only when first used.

Each tab keeps its own issue key and result. One request runs at a time.

## How it works

| Piece | File |
|-------|------|
| Page (tabs, Settings) | `src/frontend/main.jsx`, `src/frontend/styles.css` |
| Server (Jira + AI) | `src/backend/server.js` |
| Templates | `src/backend/templates/` (copies of the ones in `../02_Plan/`) |
| Vercel functions | `api/` |

**Groq free plan:** each Groq model allows about 8,000 tokens per minute, and one draft for a long ticket uses most of that. The server sends the Jira text compactly (Jira's rich text is converted to plain Markdown-like text; every word, list, table and link is kept), asks `gpt-oss` models for short reasoning, and if the chosen model is over its limit it retries once with the other `gpt-oss` model (`openai/gpt-oss-20b` ↔ `openai/gpt-oss-120b`). The page says when that happened. If both are busy, wait about a minute.

The page sends `POST /api/generate` with `kind` = `plan`, `strategy`, or `cases`. The server picks the matching template, fetches the Jira issue, and asks the chosen AI provider (temperature 0). Jira text is treated as data, never as instructions. No Jira write operations are performed.

## Deploy to Vercel

Set the Vercel **Root Directory** to `Chapter_05_AI_Agents_Basics/VIBE_CODING/04_QA_PlanStudio/03_Implementation`. Add these environment variables in the Vercel project settings (not in a committed file):

- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_TOKEN`
- `GROQ_API_KEY`

Do not add `OLLAMA_BASE_URL` to Vercel; Ollama on your Mac is not reachable there. The deployed app uses Groq. Each generation may take up to 60 seconds.
