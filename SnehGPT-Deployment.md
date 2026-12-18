# SnehGPT | Portfolio demo

React on Vercel, FastAPI on Render, MySQL on Railway, and server-side Gemini calls. Built by Nirvana Coders.

## 1. GitHub

Extract the ZIP. Create an empty personal GitHub repository. Upload the extracted contents so Frontend, Backend and README.md are at the repository root. Do not add any real .env files, credentials, node_modules or virtual environments. The package contains examples only. No Dockerfile or local MySQL export is required.

## 2. Railway database

1. In https://railway.com create a project and add MySQL. Use a fresh database. The guest demo needs a longer thread key than the original local app.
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

Deploy and save the HTTPS Render URL. Visit /health for process health and /ready for a MySQL check. Expect {"ok":true} and {"database":"connected"}. The app creates both tables during startup. Leave FRONTEND_URL unset until step 5.

## 4. Vercel frontend

Go to https://vercel.com/new and import the same repository into your personal Hobby account. Select Frontend as Root Directory, Vite as Framework Preset, npm run build as Build Command and dist as Output Directory. Use Node 22.12 or newer. Set VITE_API_URL to the Render HTTPS origin only, such as https://your-app.onrender.com. Do not append /api. This is the only variable Vercel needs. Deploy, then copy the stable production URL (not a temporary preview). History will be unavailable until the next step.

## 5. Connect and test

In Render → web service → Environment, add FRONTEND_URL with the exact Vercel origin, such as https://your-app.vercel.app. Save and redeploy. If you edit VITE_API_URL later, rebuild on Vercel too.

Try a conversation on Vercel, reload, reopen the saved chat, open a private window to check isolation and delete the test chat. If the app is waking up, allow about a minute before retrying. Use the Vercel production link on your resume.

## Troubleshooting and limits

- CORS errors usually indicate a mismatch between FRONTEND_URL and the browser origin. Only one production origin is allowed. Preview domains are different.
- A 400 when opening /api/thread directly is expected. The React app supplies a random guest header. Use /ready in your browser.
- For database timeouts, verify public proxy host and port, database status, and plan allowances. For access denied, recheck the raw username and password. Do not use your local credentials.
- Gemini 429 means a quota or rate limit was reached. For 403 or 404 check your key, model and regional availability. Keep billing disabled for a zero-cost demo.
- Render free services sleep after inactivity. Railway has a usage allowance and databases can sleep. At trial expiry switch to Free and redeploy if needed. Monitor storage, outbound traffic and quotas.
- No login. Guest access depends on a random token in localStorage. Clearing browser data loses access but does not delete records. Anyone with the same profile or token can read that guest's chats. Delete chats before leaving a shared computer. Do not enter sensitive information. Prompts and up to ten prior exchanges go to Gemini.
- Ten chat attempts per minute are allowed across the single backend worker. This does not prevent quota exhaustion. CORS only restricts browsers.
- MySQL traffic requires TLS. The default self-signed setup encrypts traffic without verifying server identity. For a stronger setup, obtain the database-specific CA securely and upload it as a Render secret file, then set MYSQL_CA_FILE to its absolute path. The proxy hostname is not checked against the generated certificate. Use only demo data.

## Local development

Use a separate empty MySQL database with TLS enabled. Copy Backend/.env.example to Backend/.env and fill it locally. Install Backend/requirements.txt in a Python 3.12 virtual environment. From Backend run uvicorn main:app --port 8080. From Frontend run npm ci then npm run dev on localhost:5173. For backend tests use a separate database named snehgpt_test and explicitly set MYSQL_DATABASE=snehgpt_test in the shell before running python -m unittest from Backend. Tests use mock Gemini responses.

## Provider documentation

[Railway MySQL](https://docs.railway.com/databases/mysql) · [Railway Free](https://docs.railway.com/pricing/free-plan) · [Render FastAPI](https://render.com/docs/deploy-fastapi) · [Render Free](https://render.com/docs/free) · [Vercel Vite](https://vercel.com/docs/frameworks/frontend/vite) · [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing)
