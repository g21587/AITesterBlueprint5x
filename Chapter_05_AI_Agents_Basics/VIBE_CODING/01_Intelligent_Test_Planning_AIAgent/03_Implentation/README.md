# Jira Test Plan Creator

Small React app that retrieves a Jira issue and drafts a test plan from the supplied template. Plans are drafts and require QA review.

## Run

Requires Node.js 20 or newer. From this folder:

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. The backend reads `JIRA_BASE_URL`, `JIRA_EMAIL`, `JIRA_TOKEN`, `GROQ_API_KEY`, and `OLLAMA_BASE_URL` from the repository-root `.env`; keep this file private. Set `OLLAMA_BASE_URL=http://localhost:11434` to use local Ollama. In Settings, choose Groq or Ollama, test the connection, and select an available model. Jira and Groq credentials stay on the server.

For production, run `npm run build` then `npm start`; the app is served at http://127.0.0.1:3001.

## Use and verification

Test the Jira connection and the selected AI provider in Settings, choose one of its available models, then enter an issue key. The app reads the issue, generates a template-based draft, and links the source issue. No Jira write operations are performed.

For Ollama, the complete test-plan instructions and template are sent as the system message, with a 16,384-token context and up to 4,096 output tokens.

Verified locally: frontend build, API startup, configuration status, input validation, model discovery, and a `llama3.1:8b` prompt test with a mock issue. Live Jira retrieval and Groq generation were not exercised.

## Deploy to Vercel

Set the Vercel **Root Directory** to `Chapter_05_AI_Agents_Basics/VIBE_CODING/01_Intelligent_Test_Planning_AIAgent/03_Implentation`. Vercel builds the Vite frontend from `npm run build` and serves the API routes as Node.js Functions. Add these environment variables in the Vercel project settings:

- `JIRA_BASE_URL`
- `JIRA_EMAIL`
- `JIRA_TOKEN`
- `GROQ_API_KEY`

Do not add `OLLAMA_BASE_URL` to Vercel; Ollama on your Mac is not reachable there. The deployed app uses Groq. Add the values in Vercel's Environment Variables settings, not in a committed file.
