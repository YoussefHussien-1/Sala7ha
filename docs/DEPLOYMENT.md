# Production Deployment

Sala7ha uses Render for the Express API and Vercel for the React/Vite frontend.

## 1. Deploy the backend to Render

Create a new **Web Service** connected to this repository.

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Add these environment variables in the Render service:

- `MONGO_URI`: MongoDB Atlas connection string.
- `JWT_SECRET`: a long, random secret.
- `JWT_EXPIRES_IN`: `7d` (optional; the application default may be used if omitted).

Render provides the `PORT` environment variable automatically. Do not hardcode a production port.

After the first successful deployment, copy the service's public origin, for example `https://your-api.onrender.com`. Do not add a trailing slash.

In Render, create a Deploy Hook for the service and copy its URL. Treat this URL as a secret.

## 2. Deploy the frontend to Vercel

Create a Vercel project connected to this repository.

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

Add the following environment variable to the Vercel project for the **Production** environment:

- `VITE_API_BASE_URL`: the Render API origin followed by `/api`, for example `https://your-api.onrender.com/api`.

The frontend reads this value when Vite builds the production bundle. Local development continues to use the existing Vite `/api` proxy.

## 3. Configure GitHub Actions secrets

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret | Value |
|---|---|
| `RENDER_DEPLOY_HOOK` | Deploy Hook URL from Render |
| `RENDER_SERVICE_URL` | Render service public origin, without trailing slash |
| `VERCEL_TOKEN` | Vercel personal access token |
| `VERCEL_ORG_ID` | Vercel team/account ID |
| `VERCEL_PROJECT_ID` | Vercel project ID |
| `VERCEL_PROJECT_URL` | Full production frontend URL, e.g. `https://your-app.vercel.app` |

The Vercel org and project IDs are available in the linked project's `.vercel/project.json` after running `vercel link`, or in the Vercel project settings.

Never commit tokens, deploy-hook URLs, database credentials, or production `.env` files.

## 4. Automated deployment behavior

The `.github/workflows/deploy.yml` workflow:

1. Starts only after the **Sala7ha CI** workflow completes successfully on `main`, or when manually started using **Actions → Sala7ha Deployment → Run workflow**.
2. Triggers the Render deploy hook.
3. Polls `/api/health` for up to five minutes and fails if the API does not become healthy.
4. Deploys the frontend to Vercel only after the backend health check passes.
5. Performs a smoke check against the production frontend URL.

A failed CI run does not deploy. A deployment run will fail with a clear message if required GitHub secrets have not been configured.

## 5. First deployment checklist

- [ ] Render service is created and its environment variables are configured.
- [ ] Render `/api/health` returns HTTP 200.
- [ ] Vercel project uses `frontend` as its root directory.
- [ ] Vercel Production environment has `VITE_API_BASE_URL` set to the Render API URL plus `/api`.
- [ ] All six GitHub Actions secrets are configured.
- [ ] Run **Sala7ha Deployment** manually once.
- [ ] Test registration, login, technician search, and service-request flows on the live site.
- [ ] Add the final Vercel URL to the main `README.md`.

> Note: The workflow automates deployments after the hosting services and secrets are configured. It does not create Render/Vercel accounts or provision MongoDB credentials.
