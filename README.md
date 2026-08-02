# Code Analyzer AI

Static analysis + AI-powered code review chatbox for JavaScript and Python.

## How it works

1. **Static analysis** catches objective, deterministic issues:
   - JavaScript → [ESLint](https://eslint.org/) (run in-process via its Node API)
   - Python → `ast.parse()` for syntax errors, plus [pyflakes](https://pypi.org/project/pyflakes/) for unused imports/vars, undefined names, etc.
2. **AI review** (Google Gemini) takes the code *and* the static analysis results as context, then gives design/readability/logic feedback that static tools can't — and answers follow-up questions in a chat interface.

Static analysis runs first so Gemini doesn't waste effort re-deriving syntax errors — it focuses on the things only a reviewer with judgment can catch.

## Setup

```bash
npm install
cp .env.example .env
# then put your Gemini API key in .env
```

Get a free Gemini API key at [aistudio.google.com](https://aistudio.google.com/apikey) — no credit card needed for the free tier.

Python analysis needs Python 3 on your PATH. For the deeper pyflakes checks (optional — syntax-error detection works without it):

```bash
pip install pyflakes
```

## Run

```bash
npm start
```

Then open **http://localhost:3000**.

## Project structure

```
server.js                  Express app entry point
routes/analyze.js          POST /analyze — runs static analysis
routes/chat.js             POST /chat    — AI review + follow-up chat
analyzers/jsAnalyzer.js    ESLint-based JS analysis
analyzers/pyAnalyzer.py    Python analysis script (ast + pyflakes)
analyzers/pyAnalyzerBridge.js  Spawns the Python script from Node
services/geminiService.js  Calls the Gemini REST API, builds review prompts
public/                    Frontend (vanilla HTML/CSS/JS chat UI)
```

## API

**POST /analyze**
```json
{ "code": "...", "language": "javascript" }
```
→ `{ "language": "javascript", "issueCount": 2, "issues": [{ "line": 3, "column": 1, "severity": "error", "type": "no-undef", "message": "..." }] }`

**POST /chat**
```json
{ "code": "...", "language": "javascript", "issues": [...], "history": [...], "message": "how can I improve this?" }
```
→ `{ "reply": "..." }`

## Next steps / ideas

- Add more languages (Java, C++) by writing another analyzer + bridge, same pattern as Python.
- Persist sessions so review history survives a page refresh.
- Show inline gutter markers in the code editor instead of a separate issues list (swap the `<textarea>` for CodeMirror/Monaco).
- Stream the Gemini response token-by-token instead of waiting for the full reply.
