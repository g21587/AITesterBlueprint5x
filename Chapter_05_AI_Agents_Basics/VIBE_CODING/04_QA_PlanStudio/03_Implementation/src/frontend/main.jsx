import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { EXPORT_FORMATS, copyText, exportDraft } from "./export/index.js";
import { CheckIcon, ChevronIcon, CopyIcon, DownloadIcon, FORMAT_ICONS } from "./icons.jsx";
import "./styles.css";

// How Markdown pieces are drawn: wide tables scroll sideways, links open in a new tab.
const markdownParts = {
  table: ({ node, ...props }) => <div className="table-wrap"><table {...props} /></div>,
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />
};

function DocumentBody({ text }) {
  return <Markdown remarkPlugins={[remarkGfm]} components={markdownParts}>{text}</Markdown>;
}

// Split the draft so the Human Review Gate can sit in its own highlighted box.
function splitReviewGate(text) {
  const match = text.match(/^#{1,6}\s*\**\s*HUMAN REVIEW GATE.*$/im);
  if (!match) return { body: text, gate: "" };
  const body = text.slice(0, match.index).replace(/\n\s*(?:-{3,}|\*{3,}|_{3,})\s*$/, "").trimEnd();
  return { body, gate: text.slice(match.index + match[0].length).trim() };
}

function CopyButton({ text }) {
  const [state, setState] = useState("");

  useEffect(() => {
    if (!state) return undefined;
    const timer = setTimeout(() => setState(""), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await copyText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button type="button" className={`action-button${state === "copied" ? " done" : ""}`} onClick={copy}>
      {state === "copied" ? <CheckIcon /> : <CopyIcon />}
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}</span>
    </button>
  );
}

function ExportMenu({ result, tab, onNote }) {
  const [open, setOpen] = useState(false);
  const [working, setWorking] = useState("");
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const itemRefs = useRef([]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (!wrapRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => { if (open) itemRefs.current[0]?.focus(); }, [open]);

  function onMenuKey(event) {
    const index = itemRefs.current.indexOf(document.activeElement);
    const count = EXPORT_FORMATS.length;
    if (event.key === "Escape" || event.key === "Tab") {
      setOpen(false);
      if (event.key === "Escape") buttonRef.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + count) % count;
      itemRefs.current[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      itemRefs.current[event.key === "Home" ? 0 : count - 1]?.focus();
    }
  }

  async function choose(format) {
    setOpen(false);
    setWorking(format.id);
    onNote("");
    try {
      onNote(await exportDraft(format.id, result, tab));
    } catch (err) {
      onNote(`Could not create the ${format.label} file: ${err.message || "unknown error"}`);
    } finally {
      setWorking("");
      buttonRef.current?.focus();
    }
  }

  return (
    <div className="export-wrap" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="action-button primary"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={Boolean(working)}
        onClick={() => setOpen((value) => !value)}
      >
        <DownloadIcon />
        <span>{working ? "Preparing…" : "Export"}</span>
        <ChevronIcon />
      </button>
      {open && (
        <div className="export-menu" role="menu" aria-label="Export format" onKeyDown={onMenuKey}>
          {EXPORT_FORMATS.map((format, index) => {
            const Icon = FORMAT_ICONS[format.id];
            return (
              <button
                key={format.id}
                ref={(element) => { itemRefs.current[index] = element; }}
                type="button"
                role="menuitem"
                className="export-item"
                onClick={() => choose(format)}
              >
                <Icon />
                <span className="export-label">{format.label}</span>
                <span className="export-ext">{format.extension}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DraftDocument({ result, tab }) {
  const { body, gate } = splitReviewGate(result.output);
  const [exportNote, setExportNote] = useState("");

  return (
    <article className="result">
      <header className="result-heading">
        <div>
          <span className="draft-badge">Draft · human review required</span>
          <h2>{result.issue.key}: {result.issue.summary}</h2>
          <a className="jira-link" href={result.issue.url} target="_blank" rel="noreferrer">Open in Jira ↗</a>
        </div>
        <div className="result-actions">
          <CopyButton text={result.output} />
          <ExportMenu result={result} tab={tab} onNote={setExportNote} />
        </div>
      </header>
      {exportNote && <p className="notice warning" role="status">{exportNote}</p>}
      {result.fellBack && (
        <p className="notice" role="status">
          The selected Groq model was over its per-minute limit, so this draft was written by {result.model}.
        </p>
      )}
      {result.complete === false && (
        <p className="notice warning" role="status">
          This draft is incomplete: the AI ran out of room before finishing. Try again, or choose a model with a larger output limit in Settings.
        </p>
      )}
      <div className="doc"><DocumentBody text={body} /></div>
      {gate && (
        <section className="review-gate" aria-label="Human review gate">
          <h3>Human review gate</h3>
          <div className="doc"><DocumentBody text={gate} /></div>
        </section>
      )}
    </article>
  );
}

// One entry per tab. `kind` is what the server uses to pick the template.
const TABS = [
  {
    kind: "plan",
    name: "Test Plan",
    eyebrow: "Jira → test plan",
    heading: "Turn a Jira issue into a test plan.",
    button: "Create test plan",
    working: "Retrieving the Jira issue and drafting your test plan…"
  },
  {
    kind: "strategy",
    name: "Test Strategy",
    eyebrow: "Jira → test strategy",
    heading: "Turn a Jira issue into a test strategy.",
    button: "Create test strategy",
    working: "Retrieving the Jira issue and drafting your test strategy…"
  },
  {
    kind: "cases",
    name: "Test Cases",
    eyebrow: "Jira → test cases",
    heading: "Turn a Jira issue into test cases.",
    button: "Create test cases",
    working: "Retrieving the Jira issue and drafting your test cases…"
  }
];

const emptyByTab = () => Object.fromEntries(TABS.map((tab) => [tab.kind, ""]));

// AI choice: saved in this browser when picked in Settings; otherwise a ready-to-use default.
const AI_CHOICE_KEY = "testPlanStudio.aiChoice";
const DEFAULT_PROVIDER = "groq";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const BACKUP_GROQ_MODEL = "openai/gpt-oss-120b";
const NOT_FOR_WRITING = /whisper|tts|playai|orpheus|guard/i; // speech and safety models can't write a draft

function readSavedChoice() {
  try {
    const saved = JSON.parse(localStorage.getItem(AI_CHOICE_KEY));
    if ((saved?.provider === "groq" || saved?.provider === "ollama") && typeof saved.model === "string" && saved.model) return saved;
  } catch {
    // Storage blocked or unreadable: fall back to the default.
  }
  return null;
}

function saveChoice(provider, model) {
  try {
    if (model) localStorage.setItem(AI_CHOICE_KEY, JSON.stringify({ provider, model }));
  } catch {
    // Storage blocked (e.g. private mode): the choice still works for this visit.
  }
}

// Hide speech and safety models from the list (keep the full list if that would leave nothing).
function writingModels(models) {
  const usable = models.filter((name) => !NOT_FOR_WRITING.test(name));
  return usable.length ? usable : models;
}

// The first preferred model that is available, otherwise the first model that can write text.
function pickModel(models, preferred = []) {
  const match = preferred.find((name) => name && models.includes(name));
  return match || models.find((name) => !NOT_FOR_WRITING.test(name)) || models[0] || "";
}

const groqPreference = (current) => [current, DEFAULT_GROQ_MODEL, BACKUP_GROQ_MODEL];

const modelsEndpoint = (provider) => (provider === "ollama" ? "/api/ollama/models" : "/api/ai/models");

async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

// Decides which provider and model to start with, without any clicks in Settings:
// 1. the choice saved in this browser, if that provider answers and still has the model;
// 2. otherwise Groq with openai/gpt-oss-20b, then openai/gpt-oss-120b, then the first model that can write.
async function chooseStartingModel(status) {
  const saved = readSavedChoice();
  if (saved && (saved.provider === "ollama" ? status.ollamaConfigured : status.groqConfigured)) {
    try {
      const list = writingModels((await request(modelsEndpoint(saved.provider))).models);
      if (list.includes(saved.model)) return { provider: saved.provider, model: saved.model, models: list };
    } catch {
      // Saved provider not reachable (for example Ollama is not running): use the default below.
    }
  }
  if (!status.groqConfigured) throw new Error("Groq is not configured on the server. Open Settings to choose a provider and model.");
  const list = writingModels((await request(modelsEndpoint("groq"))).models);
  const model = pickModel(list, groqPreference());
  if (!model) throw new Error("Groq has no models available right now. Open Settings to choose a provider and model.");
  return { provider: "groq", model, models: list };
}

function GearIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function App() {
  const [page, setPage] = useState("home");
  const [activeKind, setActiveKind] = useState("plan");
  const [issueKeys, setIssueKeys] = useState(emptyByTab);
  const [results, setResults] = useState(() => Object.fromEntries(TABS.map((tab) => [tab.kind, null])));
  const [tabErrors, setTabErrors] = useState(emptyByTab);
  const [model, setModel] = useState("");
  const [provider, setProvider] = useState(DEFAULT_PROVIDER);
  const [status, setStatus] = useState(null);
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [setup, setSetup] = useState("loading"); // loading | ready | failed

  const tab = TABS.find((item) => item.kind === activeKind);
  const result = results[activeKind];
  const tabError = tabErrors[activeKind];

  // Makes sure a provider and model are set, picking the saved choice or the default if needed.
  async function ensureModel() {
    if (model) return { provider, model };
    setSetup("loading");
    try {
      const currentStatus = status || await request("/api/status");
      setStatus(currentStatus);
      const choice = await chooseStartingModel(currentStatus);
      setProvider(choice.provider);
      setModels(choice.models);
      setModel(choice.model);
      setSetup("ready");
      return choice;
    } catch (err) {
      setSetup("failed");
      throw err;
    }
  }

  // First visit or reload: pick the model straight away, so nobody has to open Settings.
  useEffect(() => {
    ensureModel().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseProvider(nextProvider) {
    setProvider(nextProvider);
    setModel("");
    setModels([]);
    setError("");
  }

  function chooseModel(nextModel) {
    setModel(nextModel);
    saveChoice(provider, nextModel);
  }

  async function loadModels() {
    setBusy("models");
    setError("");
    try {
      const found = await request(modelsEndpoint(provider));
      const list = writingModels(found.models);
      const chosen = pickModel(list, provider === "groq" ? groqPreference(model) : [model]);
      setModels(list);
      setModel(chosen);
      saveChoice(provider, chosen);
      setSetup(chosen ? "ready" : "failed");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function testJira() {
    setBusy("jira");
    setError("");
    try {
      const found = await request("/api/test-jira", { method: "POST" });
      setStatus((current) => ({ ...current, jiraUser: found.user }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function generate(event) {
    event.preventDefault();
    if (busy) return;
    const kind = activeKind;
    setBusy(kind);
    setTabErrors((current) => ({ ...current, [kind]: "" }));
    setResults((current) => ({ ...current, [kind]: null }));
    try {
      // If no model is set yet (still loading, or the first try failed), pick one now.
      const choice = await ensureModel();
      const output = await request("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, issueKey: issueKeys[kind], model: choice.model, provider: choice.provider })
      });
      setResults((current) => ({ ...current, [kind]: output }));
    } catch (err) {
      setTabErrors((current) => ({ ...current, [kind]: err.message }));
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="shell">
      <div className="card">
        <header className="topbar">
          <a className="brand" href="#" onClick={() => setPage("home")}>
            <span className="brand-mark">QA</span>
            <span>Test Plan Studio</span>
          </a>
          <button className="quiet-button" onClick={() => setPage(page === "home" ? "settings" : "home")}>
            {page === "home" ? <><GearIcon /> Settings</> : "← Back"}
          </button>
        </header>

        {page === "home" ? (
          <>
            <nav className="tabs" role="tablist" aria-label="What to create">
              {TABS.map((item) => (
                <button
                  key={item.kind}
                  id={`tab-${item.kind}`}
                  type="button"
                  role="tab"
                  aria-selected={item.kind === activeKind}
                  aria-controls="tab-panel"
                  className={item.kind === activeKind ? "tab active" : "tab"}
                  onClick={() => setActiveKind(item.kind)}
                >
                  {item.name}
                </button>
              ))}
            </nav>

            <section className="workspace" id="tab-panel" role="tabpanel" aria-labelledby={`tab-${activeKind}`}>
              <div className="intro">
                <p className="eyebrow">{tab.eyebrow}</p>
                <h1>{tab.heading}</h1>
                <p>Grounded in the issue details. Ready for QA review.</p>
              </div>
              <form className="composer" onSubmit={generate}>
                <label htmlFor="issue-key">Jira issue</label>
                <div className="composer-row">
                  <input
                    id="issue-key"
                    autoComplete="off"
                    placeholder="e.g. KAN-1"
                    value={issueKeys[activeKind]}
                    onChange={(event) => setIssueKeys((current) => ({ ...current, [activeKind]: event.target.value }))}
                    required
                  />
                  <button className="primary-button" disabled={Boolean(busy)}>
                    {busy === activeKind ? "Creating…" : tab.button}
                  </button>
                </div>
                {model ? (
                  <p className="hint">Using {provider === "ollama" ? "Ollama" : "Groq"} · {model} · change in Settings</p>
                ) : setup === "loading" ? (
                  <p className="hint">Connecting to the AI model…</p>
                ) : (
                  <p className="hint">Could not pick an AI model automatically. Open Settings to choose a provider and model.</p>
                )}
              </form>

              {error && <p className="notice error" role="alert">{error}</p>}
              {tabError && <p className="notice error" role="alert">{tabError}</p>}
              {busy === activeKind && <p className="notice">{tab.working}</p>}
              {busy && busy !== activeKind && TABS.some((item) => item.kind === busy) && (
                <p className="notice">Another tab is still working. Please wait for it to finish.</p>
              )}
              {result && <DraftDocument key={`${activeKind}-${result.issue.key}`} result={result} tab={tab} />}
            </section>
          </>
        ) : (
          <section className="settings">
            <div className="intro">
              <p className="eyebrow">Configuration</p>
              <h1>Settings</h1>
              <p>Credentials stay on the server and are never sent to the browser.</p>
            </div>
            <div className="settings-grid">
              <article className="settings-card">
                <div className="card-title">
                  <span className="card-icon">↗</span>
                  <div><h2>Jira connection</h2><p>Server environment configuration</p></div>
                </div>
                <div className="status-row"><span>Jira URL, email &amp; API token</span><strong>{status?.jiraConfigured ? "Configured" : "Missing"}</strong></div>
                <button className="secondary-button" onClick={testJira} disabled={Boolean(busy) || !status?.jiraConfigured}>
                  {busy === "jira" ? "Testing…" : status?.jiraUser ? `Connected as ${status.jiraUser}` : "Test connection"}
                </button>
              </article>
              <article className="settings-card">
                <div className="card-title">
                  <span className="card-icon purple">✳</span>
                  <div><h2>AI provider</h2><p>Choose where drafts are generated</p></div>
                </div>
                <div className="provider-picker" role="group" aria-label="AI provider">
                  <button type="button" className={provider === "groq" ? "selected" : ""} aria-pressed={provider === "groq"} onClick={() => chooseProvider("groq")}>Groq</button>
                  <button type="button" className={provider === "ollama" ? "selected" : ""} aria-pressed={provider === "ollama"} onClick={() => chooseProvider("ollama")} disabled={!status?.ollamaConfigured}>Ollama</button>
                </div>
                <div className="status-row">
                  <span>{provider === "ollama" ? "Local Ollama server" : "Groq API key"}</span>
                  <strong>
                    {provider === "ollama"
                      ? (status?.ollamaConfigured ? "Configured" : "Missing")
                      : (status?.groqConfigured ? "Configured" : "Missing")}
                  </strong>
                </div>
                <button
                  className="secondary-button"
                  onClick={loadModels}
                  disabled={Boolean(busy) || (provider === "ollama" ? !status?.ollamaConfigured : !status?.groqConfigured)}
                >
                  {busy === "models"
                    ? "Checking…"
                    : models.length
                      ? "Refresh models"
                      : provider === "ollama" ? "Find local models" : "Test Groq connection"}
                </button>
                {models.length > 0 && (
                  <label className="model-select">
                    Model
                    <select value={model} onChange={(event) => chooseModel(event.target.value)}>
                      {models.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>
                )}
                {provider === "ollama" && (
                  <p className="hint">
                    {status?.vercel
                      ? "Ollama on your Mac cannot be reached from Vercel. Use Groq for the deployed app."
                      : "Ollama runs locally at the URL set in the repository .env."}
                  </p>
                )}
              </article>
            </div>
            {error && <p className="notice error" role="alert">{error}</p>}
          </section>
        )}
        <footer>Generated plans are drafts. Review and approve before creating test cases.</footer>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
