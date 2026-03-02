# WorkOS + Convex Setup Guide (Step by Step)

This guide is for first-time setup when you are not familiar with WorkOS or Convex.

The order below matters:
1. Set up WorkOS first.
2. Use values from WorkOS while configuring Convex.
3. Add local app env vars and Convex backend env vars.

---

## What You Are Setting Up

- **WorkOS** provides authentication (login/session tokens).
- **Convex** verifies those tokens and powers the backend used by this app.
- **Remix app (`.env.local`)** needs browser-safe auth settings.
- **Convex deployment env vars** needs server-side auth and API settings.

---

## 1) Create or Access a WorkOS Application

1. Sign in to WorkOS dashboard and create an application (or open an existing one for this project).
2. Add this redirect URI for local development:
   - `http://127.0.0.1:5173`
3. Copy the **Client ID** from WorkOS.

You will use that value for:
- `VITE_WORKOS_CLIENT_ID` (local app env)
- `WORKOS_CLIENT_ID` (Convex env)

> Note: This project uses `VITE_WORKOS_API_HOSTNAME=apiauth.convex.dev`.

---

## 2) Create/Access Convex Project + Deployment

1. Sign in to Convex and create/select your project.
2. Ensure you have a deployment URL (used as `VITE_CONVEX_URL`).
3. Create/find a Convex OAuth client for this project and copy:
   - `CONVEX_OAUTH_CLIENT_ID`
   - `CONVEX_OAUTH_CLIENT_SECRET`

In Convex dashboard, go to:
`Team Settings -> Your OAuth Applications -> Create Application`
to get these values.

---

## 3) Fill Local App Env (`.env.local`)

Create/update `chef-learning/.env.local`:

```env
VITE_CONVEX_URL=<your convex deployment url>
CONVEX_OAUTH_CLIENT_ID=<your convex oauth client id>
VITE_WORKOS_CLIENT_ID=<your workos client id>
VITE_WORKOS_REDIRECT_URI=http://127.0.0.1:5173
VITE_WORKOS_API_HOSTNAME=apiauth.convex.dev
LEARNING_MVP_ENABLED=1
```

Optional provider keys (if needed in your workflow):

```env
ANTHROPIC_API_KEY=<key>
GOOGLE_API_KEY=<key>
OPENAI_API_KEY=<key>
XAI_API_KEY=<key>
```

---

## 4) Fill Convex Backend Env Vars

In Convex dashboard, open:
`Project -> Settings -> Environment Variables`

Add:

```env
BIG_BRAIN_HOST=https://api.convex.dev
CONVEX_OAUTH_CLIENT_ID=<same oauth client id>
CONVEX_OAUTH_CLIENT_SECRET=<oauth client secret>
WORKOS_CLIENT_ID=<same workos client id>
```

---

## 5) Activate Convex Auth Provider (Important)

If Convex shows:
`This deployment has no authentication providers yet.`

Do this:

1. Confirm `WORKOS_CLIENT_ID` is set in Convex dashboard env vars.
2. From `chef-learning/`, run:

```bash
npx convex dev --once
```

This pushes `convex/auth.config.ts` to your deployment so the `customJwt` provider is registered.

Then refresh Convex dashboard auth/providers.

---

## 6) Sync + Run

From `chef-learning/`:

```bash
npx convex dev --once
```

Then run development (single command, single terminal):

```bash
pnpm run dev
```

This starts both the Remix app and `convex dev` together.

Open:
- `http://127.0.0.1:5173`

---

## Env Variable Source Map (Where To Get Each Value)

- `VITE_WORKOS_CLIENT_ID` -> WorkOS dashboard -> Application -> Client ID
- `VITE_WORKOS_REDIRECT_URI` -> your local/dev app URL (`http://127.0.0.1:5173` for local)
- `VITE_WORKOS_API_HOSTNAME` -> fixed for this project: `apiauth.convex.dev`
- `WORKOS_CLIENT_ID` -> same value as `VITE_WORKOS_CLIENT_ID`
- `VITE_CONVEX_URL` -> Convex dashboard -> Deployment URL
- `CONVEX_OAUTH_CLIENT_ID` -> Convex dashboard -> Team Settings -> Your OAuth Applications -> Create Application
- `CONVEX_OAUTH_CLIENT_SECRET` -> Convex dashboard -> Team Settings -> Your OAuth Applications -> Create Application
- `BIG_BRAIN_HOST` -> fixed for standard hosted API: `https://api.convex.dev`

---

## Quick Troubleshooting

- **"Unauthorized" or login loop**: check `VITE_WORKOS_CLIENT_ID`, redirect URI, and `WORKOS_CLIENT_ID` match.
- **"This deployment has no authentication providers yet."**: set `WORKOS_CLIENT_ID` in Convex env vars, run `npx convex dev --once`, then refresh dashboard.
- **Convex env errors**: ensure Convex dashboard env vars are set and redeploy/sync with `npx convex dev --once`.
- **Wrong host/redirect**: local must use `127.0.0.1` (not `localhost`) if your WorkOS app only allows that redirect.
