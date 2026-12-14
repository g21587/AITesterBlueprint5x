import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

function App() {
  const [page, setPage] = useState("home");
  const [issueKey, setIssueKey] = useState("");
  const [model, setModel] = useState("");
  const [provider, setProvider] = useState("groq");
  const [plan, setPlan] = useState(null);
  const [status, setStatus] = useState(null);
  const [models, setModels] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    request("/api/status").then(setStatus).catch((err) => setError(err.message));
  }, []);

  function chooseProvider(nextProvider) {
    setProvider(nextProvider);
    setModel("");
    setModels([]);
    setError("");
  }

  async function loadModels() {
    setBusy("models");
    setError("");
    try {
      const endpoint = provider === "ollama" ? "/api/ollama/models" : "/api/ai/models";
      const result = await request(endpoint);
      setModels(result.models);
      setModel(result.models[0] || "");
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
      const result = await request("/api/test-jira", { method: "POST" });
      setStatus((current) => ({ ...current, jiraUser: result.user }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function generatePlan(event) {
    event.preventDefault();
    if (busy) return;
    setBusy("plan");
    setError("");
    setPlan(null);
    try {
      setPlan(await request("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issueKey, model, provider })
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={() => setPage("home")}>
          <span className="brand-mark">TP</span>
          <span>Test Plan Creator</span>
        </a>
        <button className="quiet-button" onClick={() => setPage(page === "home" ? "settings" : "home")}>
          {page === "home" ? "Settings" : "← Back"}
        </button>
      </header>

      {page === "home" ? (
        <section className="workspace">
          <div className="intro">
            <p className="eyebrow">JIRA → TEST PLAN</p>
            <h1>Turn a Jira issue into a test plan.</h1>
            <p>Grounded in the issue details. Ready for QA review.</p>
          </div>
          <form className="composer" onSubmit={generatePlan}>
            <label htmlFor="issue-key">Jira issue</label>
            <div className="composer-row">
              <input
                id="issue-key"
                autoComplete="off"
                placeholder="e.g. QA-123"
                value={issueKey}
                onChange={(event) => setIssueKey(event.target.value)}
                required
              />
              <button className="primary-button" disabled={Boolean(busy) || !model}>
                {busy === "plan" ? "Creating…" : "Create test plan"}
              </button>
            </div>
            {model ? (
              <p className="hint">Using {provider === "ollama" ? "Ollama" : "Groq"} · {model}</p>
            ) : (
              <p className="hint">Choose an AI provider and model in Settings to get started.</p>
            )}
          </form>

          {error && <p className="notice error" role="alert">{error}</p>}
          {busy === "plan" && <p className="notice">Retrieving the Jira issue and drafting your plan…</p>}
          {plan && (
            <article className="result">
              <div className="result-heading">
                <div>
                  <p className="eyebrow">DRAFT · HUMAN REVIEW REQUIRED</p>
                  <h2>{plan.issue.key}: {plan.issue.summary}</h2>
                </div>
                <a href={plan.issue.url} target="_blank" rel="noreferrer">Open in Jira ↗</a>
              </div>
              <pre>{plan.testPlan}</pre>
            </article>
          )}
        </section>
      ) : (
        <section className="settings">
          <div className="intro">
            <p className="eyebrow">CONFIGURATION</p>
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
                <div><h2>AI provider</h2><p>Choose where test plans are generated</p></div>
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
                  <select value={model} onChange={(event) => setModel(event.target.value)}>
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
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
