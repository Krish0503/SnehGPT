# SnehGPT | Portfolio demo

React on Vercel, FastAPI on Render, MySQL on Railway, and server-side Gemini calls. Built by Nirvana Coders.

## 1. GitHub

Deploy the tracked project files from GitHub with Backend and Frontend at the repository root. Review the staged changes before pushing. Keep actual credentials in the provider environment settings. Commit only blank or local example settings.

**Privacy warning.** Anyone who can reach the API can read and delete shared conversations and consume Gemini quota. Use a database containing only demo data for public deployments. Keep existing private databases private.

## 2. Railway database

1. Select the intended Railway MySQL service. No reset or data migration is needed for an existing SnehGPT schema.

2. Open MySQL → Settings → Networking. Enable Public Access / TCP Proxy for internal port 3306 if it is not already enabled. Render cannot use Railway's private host.
3. Write down the proxy hostname and the assigned external port. For example, for example.proxy.rlwy.net:15140 the host is example.proxy.rlwy.net and the port is 15140. Use your actual pair.
4. In the MySQL Variables panel reveal MYSQLDATABASE, MYSQLUSER and MYSQLPASSWORD only when entering them in Render. Use the actual values. Railway variable references cannot resolve outside Railway. Avoid copying a whole connection URI into a hostname field.
5. If Public Access is unavailable on your plan, check account verification before continuing. Do not upgrade or enable billing if you need a strictly free deployment.

## 3. Render backend

In https://dashboard.render.com create a Web Service from the GitHub repo. Choose Free and use these settings.

| Setting | Value |
|---|---|
| Root Directory | Backend |
| Runtime | Python 3 |
| Build Command | pip install -r requirements.txt |
| Start Command | uvicorn main:app --host 0.0.0.0 --port $PORT |
| Health Check Path | /health |

Set each variable separately under Environment. Paste plain values without quotation marks.

| Name | Value |
|---|---|
| MYSQL_HOST | Public TCP proxy hostname from Railway |
| MYSQL_PORT | Public TCP proxy port from Railway |
| MYSQL_DATABASE | Railway MYSQLDATABASE |
| MYSQL_USER | Railway MYSQLUSER |
| MYSQL_PASSWORD | Railway MYSQLPASSWORD |
| GEMINI_API_KEY | Key for a free-tier project from https://aistudio.google.com/apikey |
| GEMINI_MODEL | gemini-3.8-flash |

Deploy and save the HTTPS Render URL. Keep the health check path at `/health`. A GET returns HTTP 200 with `{"ok":true}`. Check `/ready` separately. It runs SELECT 1 and returns HTTP 200 with `{"database":"connected"}` or HTTP 503 when MySQL is unavailable. Missing tables are created at startup, with a retry on subsequent database requests if startup fails. Existing tables are preserved. Set FRONTEND_URL to the stable Vercel origin once available. If unset, only local development origins are allowed by CORS.

## 4. Vercel frontend

Go to https://vercel.com/new and import the same repository into your personal Hobby account. Select Frontend as Root Directory, Vite as Framework Preset, npm run build as Build Command and dist as Output Directory. Use Node 22.12 or newer. Set VITE_API_URL to the Render HTTPS origin only, such as https://your-app.onrender.com. Do not append /api. This is the only variable Vercel needs. Deploy, then copy the stable production URL (not a temporary preview). History will be unavailable until the next step.

## 5. Connect and test

In Render → web service → Environment, add FRONTEND_URL with the exact Vercel origin, such as https://your-app.vercel.app. Save and redeploy. If you edit VITE_API_URL later, rebuild on Vercel too.

Verify both probes and check that history loads from the Vercel app. For an existing service, redeploy the revised commit on Render and rebuild the Vercel frontend with its production environment variables.

## Troubleshooting and limits

- If /health returns 404, check the deployed commit, Backend root directory and start command.
- If /ready returns 503, check the public proxy host and port, credentials, database name and permissions.
- For browser CORS errors, match FRONTEND_URL to the exact Vercel origin including HTTPS. Preview domains are separate origins.
- The app has no login, guest isolation or application rate limit. CORS restricts browser access only. Prompts and up to ten prior exchanges go to Gemini. The database client does not explicitly enforce TLS.

## Local development

Use a local MySQL database. Copy Backend/.env.example to Backend/.env and fill it locally. Install Backend/requirements.txt in a Python 3.12 virtual environment. From Backend run uvicorn main:app --port 8080. From Frontend run npm ci then npm run dev on localhost:5173. For backend tests use a separate database named snehgpt_test and explicitly set MYSQL_DATABASE=snehgpt_test in the shell before running python -m unittest from Backend. Tests use mock Gemini responses.

## Provider documentation

[Railway MySQL](https://docs.railway.com/databases/mysql) · [Railway Free](https://docs.railway.com/pricing/free-plan) · [Render FastAPI](https://render.com/docs/deploy-fastapi) · [Render Free](https://render.com/docs/free) · [Vercel Vite](https://vercel.com/docs/frameworks/frontend/vite) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
