<p align="center">
  <img src="Frontend/public/mark.svg" width="72" height="72" alt="">
</p>

<h1 align="center">SnehGPT</h1>

<p align="center">
  A conversational AI app built by Nirvana Coders with React, FastAPI, MySQL and Google Gemini.
</p>

<p align="center">
  <a href="https://sneh-gpt.vercel.app/"><strong>Try the live demo</strong></a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="SnehGPT-Deployment.md">Deployment guide</a>
</p>

> [!WARNING]
> **The public demo has shared chat history.** Anyone with API access can read or delete conversations. Use sample prompts and keep personal information, passwords and API keys out of the chat.

## Try a conversation

Ask **“Write a Python function that finds the first repeated word in a sentence.”** Then ask **“Can you make it ignore punctuation and explain the time complexity?”** Copy the highlighted code, reload the page and search for the original prompt in the sidebar to reopen the conversation.

## Features

- **Follow-up questions** use up to 10 previous exchanges from the selected conversation.
- **Saved conversations** appear in order of recent activity. Search by title, reopen a thread or delete it with its messages.
- **Markdown replies** include syntax-highlighted code blocks. Copy a single snippet or the entire answer.
- **Responsive layout** includes a collapsible sidebar and light and dark themes. The browser remembers your theme.

## How it works

```mermaid
flowchart LR
    A["React + Vite<br/>Vercel"] <-->|HTTPS| B["FastAPI<br/>Render"]
    B <-->|SQLAlchemy + PyMySQL| C[("MySQL<br/>Railway")]
    B <-->|generateContent| D["Google Gemini"]
```

FastAPI loads recent messages from MySQL and sends them with the new prompt to Gemini. Once Gemini replies, the backend saves the prompt and response together in a single transaction. Failed requests leave the conversation unchanged. The full history stays in MySQL until the thread is deleted.

## Run locally

These commands use Windows PowerShell. Install Git, Python 3.12, Node.js 22.12 or newer and MySQL 8. Obtain a [Gemini API key](https://aistudio.google.com/apikey).

```powershell
git clone https://github.com/Krish0503/SnehGPT.git
Set-Location SnehGPT
```

### 1. Prepare MySQL

For a fresh installation, replace the password placeholder and run the following once as a MySQL administrator. Skip this step if you already have a dedicated database and user.

```sql
CREATE DATABASE snehgpt CHARACTER SET utf8mb4;
CREATE USER 'snehgpt'@'localhost' IDENTIFIED BY 'REPLACE_WITH_YOUR_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, REFERENCES ON snehgpt.* TO 'snehgpt'@'localhost';
```

### 2. Start FastAPI

```powershell
Set-Location Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Edit [the backend settings](Backend/.env.example) in your local `Backend/.env` copy. Keep credentials out of Git and frontend code.

| Variable | Local value |
| --- | --- |
| `MYSQL_HOST`, `MYSQL_PORT` | `127.0.0.1`, `3306` |
| `MYSQL_DATABASE`, `MYSQL_USER` | `snehgpt` for both if you used the SQL above |
| `MYSQL_PASSWORD` | Your MySQL user's password |
| `GEMINI_API_KEY` | Your Google AI Studio key |
| `GEMINI_MODEL` | Set to `gemini-3.1-flash-lite` to match the tested setup, or choose a model available to your account |
| `FRONTEND_URL` | Leave blank for local Vite development |

Save the file and run the server from `Backend`. SQLAlchemy creates any missing tables.

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8080
```

Check [database readiness](http://localhost:8080/ready) and open the [interactive API docs](http://localhost:8080/docs).

### 3. Start React

Open a second PowerShell window in the repository root.

```powershell
Set-Location Frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Open [localhost:5173](http://localhost:5173). The frontend defaults to `http://localhost:8080`. To change the API origin, set `VITE_API_URL` in `Frontend/.env` using [the frontend example](Frontend/.env.example) and restart Vite.

## API reference

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check that the API process is running |
| GET | `/ready` | Check MySQL connectivity. Returns 503 if unavailable |
| POST | `/api/chat` | Send a message and receive a reply |
| GET | `/api/thread` | List conversations by recent activity |
| GET | `/api/thread/{thread_id}` | Read messages in chronological order |
| DELETE | `/api/thread/{thread_id}` | Delete a conversation and its messages |

To try a local chat request, run this in PowerShell. Reuse the thread ID for follow-up questions.

```powershell
$thread = [guid]::NewGuid().ToString()
$body = @{ threadId = $thread; message = "Explain binary search in two sentences." } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/chat -ContentType application/json -Body $body
```

## Tests and build

From `Backend`, run the deployment checks with mocked database connections.

```powershell
.\.venv\Scripts\python.exe -m unittest -v test_api.DeploymentTests
```

For the full integration suite, create a **separate, empty** MySQL database named `snehgpt_test` and grant the test user the same permissions as above. These tests create and delete test conversations and mock Gemini. Run them in a fresh PowerShell window from `Backend`.

```powershell
$env:MYSQL_DATABASE = "snehgpt_test"
try { .\.venv\Scripts\python.exe -m unittest -v }
finally { Remove-Item Env:MYSQL_DATABASE }
```

From `Frontend`, check the code and build the production bundle in `dist/`.

```powershell
npm.cmd run lint
npm.cmd run build
```

## Deployment

| Service | Configuration |
| --- | --- |
| Railway | Supply the public MySQL proxy host and port, database name and credentials to Render. |
| Render | Use `Backend` as the root, `/health` for health checks and the Vercel production origin for `FRONTEND_URL`. |
| Vercel | Use `Frontend` as the root and set `VITE_API_URL` to the Render HTTPS origin before building. |

See the [deployment guide](SnehGPT-Deployment.md) for commands, environment variables and troubleshooting. Before handling private conversations, add authentication and enforce thread ownership on the server.
