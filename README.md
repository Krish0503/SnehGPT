# SnehGPT

The original React client connects to FastAPI on port 8080. SQLAlchemy stores conversations in MySQL. The backend calls the [Gemini API](https://ai.google.dev/api/generate-content) over HTTPS.

## Windows setup

Extract the ZIP first. Use Python 3.12, MySQL Server 8.0 or 8.4, and Node.js 22.12+ with npm. Node is only needed for the React tooling. Keep the server local because everyone who can reach the API shares the same chat history and Gemini quota.

### 1. Set up MySQL

Start MySQL Server and connect in MySQL Workbench as an administrator. For a fresh installation, replace the password placeholder with a unique password before running these statements once.

```sql
CREATE DATABASE snehgpt CHARACTER SET utf8mb4;
CREATE USER 'snehgpt'@'localhost' IDENTIFIED BY 'REPLACE_WITH_YOUR_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, INDEX, REFERENCES ON snehgpt.* TO 'snehgpt'@'localhost';
```

If you already have a dedicated database and account, enter their details in the next step. SQLAlchemy creates the threads and messages tables at startup. This project starts with empty history. The original ZIP contained no MongoDB records.

### 2. Configure the backend

Open PowerShell in the extracted SnehGPT folder.

```powershell
Set-Location Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
notepad .env
```

Set MYSQL_PASSWORD to the password you chose and GEMINI_API_KEY to your [Google AI Studio API key](https://aistudio.google.com/apikey). Save and close the file. Keep .env private. If needed, change GEMINI_MODEL to a [model available to your account](https://ai.google.dev/gemini-api/docs/models) that supports generateContent. The default is gemini-3.8-flash.

Run this command from Backend each time you start the API.

```powershell
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8080
```

Leave the terminal running. Open http://localhost:8080/docs to inspect the API. GET http://localhost:8080/api/thread should initially return an empty array.

### 3. Start React

Open a second PowerShell window in the SnehGPT folder.

```powershell
Set-Location Frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Open http://localhost:5173. On later runs, skip npm ci. If Vite reports a Node version error, update Node to 22.12 or newer.

### 4. Check the chat

Send “Remember the word mango.” Then ask “Which word did I give you?” Click New Chat to refresh the sidebar, reopen the saved conversation and try deleting it. The unchanged sidebar fetches its list when switching threads or reloading. The backend sends up to 10 previous exchanges from the selected thread plus your new prompt to Google. MySQL retains the full thread until deletion.

If a request fails, the unchanged UI can display the error like an assistant message. Failed exchanges are not saved. Check the backend terminal for database connection errors. For Gemini errors, check the key, model access and quota.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | /health | Process health |
| GET | /ready | MySQL connectivity, HTTP 503 if unavailable |
| POST | /api/chat | Accepts {"threadId":"demo","message":"Hello"} and returns {"reply":"..."} |
| GET | /api/thread | Thread summaries ordered by recent activity |
| GET | /api/thread/{thread_id} | Messages in chronological order |
| DELETE | /api/thread/{thread_id} | Deletes a thread and its messages |

## Optional integration tests

Create a separate empty database named snehgpt_test with the same permissions for your test account. In a new PowerShell window in Backend, run the following. Tests use real MySQL and mock the outgoing Gemini call. They skip unless the test database is explicitly selected.

```powershell
$env:MYSQL_DATABASE = "snehgpt_test"
.\.venv\Scripts\python.exe -m unittest -v
Remove-Item Env:MYSQL_DATABASE
```
