<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://chef.convex.dev/github-header-dark.svg">
    <img alt="Chef by Convex'" src="https://chef.convex.dev/github-header-light.svg" width="600">
  </picture>
</p>

TL/DR; Start with the foundations of JavaScript. Then learn TypeScript, front-end, back-end, and all the while with an AI tutor that will help, but push you to actually learn to code, not just vibe it out.

This project is a loving fork of Chef.  It is an open source project that we hope will serve as an easy to use learning environment for anyone interested in JavaScript/Typescript. The intent is to learn full stack development (including how to build with Convex). 

Our philosophy is to help learners start with training wheels and then slowly work all the way up to developing full-stack applications. Goal: Eventually learners will be using AI-driven development workflows like the pros, but basics first! Learners collaborate with AI to practice the fundamentals of coding, gently working all the way up to full Agentic software development practices. 

Give it a try.

[Chef](https://chef.convex.dev) is the only AI app builder that knows backend. It builds full-stack web apps with a built-in database, zero config auth, file uploads,
real-time UIs, and background workflows. If you want to check out the secret sauce that powers Chef, you can view or download the system prompt [here](https://github.com/get-convex/chef/releases/latest).

Chef's capabilities are enabled by being built on top of [Convex](https://convex.dev), the open-source reactive database designed to make life easy for web app developers. The "magic" in Chef is just the fact that it's using Convex's APIs, which are an ideal fit for codegen.

Development of the Chef is led by the Convex team. We
[welcome bug fixes](./CONTRIBUTING.md) and
[love receiving feedback](https://discord.gg/convex).

This project is a fork of the `stable` branch of [bolt.diy](https://github.com/stackblitz-labs/bolt.diy).

## Developer Getting Started

Visit our [documentation](https://docs.convex.dev/chef) for platform background and the prompting [guide](https://stack.convex.dev/chef-cookbook-tips-working-with-ai-app-builders).

> [!IMPORTANT]
> This repository uses Convex/WorkOS auth wiring from the upstream Chef project. If you plan to redistribute this fork, you should replace auth with your own provider setup.

### Prerequisites

- Node.js `>=18.18` (recommended: current LTS)
- `pnpm` (workspace package manager)
- Convex account and a Convex project/deployment

### 1) Clone and install

```bash
git clone https://github.com/get-convex/chef.git
cd chef
corepack enable
corepack pnpm install
```

### 2) Configure environment

Create `.env.local` for the Remix app and set at least:

```env
VITE_CONVEX_URL=<your convex deployment url>
CONVEX_OAUTH_CLIENT_ID=<your convex oauth app client id>
VITE_WORKOS_CLIENT_ID=<workos client id>
VITE_WORKOS_REDIRECT_URI=http://127.0.0.1:5173
VITE_WORKOS_API_HOSTNAME=apiauth.convex.dev
LEARNING_MVP_ENABLED=1
```

If using LLM providers server-side, add one or more:

```env
ANTHROPIC_API_KEY=<key>
GOOGLE_API_KEY=<key>
OPENAI_API_KEY=<key>
XAI_API_KEY=<key>
```

Configure Convex deployment and backend environment:

```bash
npx convex dev --once
```

Set Convex env vars (Convex dashboard -> Settings -> Environment Variables):

Get `CONVEX_OAUTH_CLIENT_ID` and `CONVEX_OAUTH_CLIENT_SECRET` from:
`Convex dashboard -> Team Settings -> Your OAuth Applications -> Create Application`.

```env
BIG_BRAIN_HOST=https://api.convex.dev
CONVEX_OAUTH_CLIENT_ID=<same oauth client id>
CONVEX_OAUTH_CLIENT_SECRET=<oauth client secret>
WORKOS_CLIENT_ID=<workos client id>
```

### 3) Run local development

Run both the Remix app and Convex dev server from one terminal:

```bash
pnpm run dev
```

Open `http://127.0.0.1:5173`.

### 4) Run type checks and tests

```bash
pnpm run tsc
pnpm run test
```

## Technical Architecture

This fork keeps Chef’s core architecture and adds a learning layer (lessons + tutor + checks + scoring).

### High-level flow

1. Learner opens `/learn/:track/:lesson`.
2. Lesson content is loaded from `curriculum/<track>/<lesson>/`.
3. Starter files are mounted into the existing Chef workbench (right pane).
4. Visible checks run via `/api/learn/visible-check`.
5. Submit starts hidden evaluation via `/api/learn/submit`; client polls `/api/learn/evaluation/:jobId`.
6. Tutor guidance goes through `/api/tutor` with strict guardrails (no full solutions).
7. Attempts, hints, evaluations, and progress are persisted in Convex tables/functions.

### File structure (core areas)

```text
app/
  components/
    learn/                  # Lesson/Tutor/Checks UI + learning workspace shell
  lib/
    learning/               # Curriculum types/loader/guardrails/scoring
    .server/                # Visible + hidden evaluators, tutor server logic
    flags/                  # Feature flags (learning toggle)
  routes/
    learn.$track.$lesson.tsx
    api.tutor.ts
    api.learn.visible-check.ts
    api.learn.submit.ts
    api.learn.evaluation.$jobId.ts

convex/
  schema.ts                 # Learning tables + existing Chef tables
  lessons.ts
  attempts.ts
  evaluations.ts
  hints.ts
  progress.ts

curriculum/
  js-ts/
    <lesson>/
      metadata.json
      lesson.md
      hints.json
      starter/
      tests/

chef-agent/                 # Agent prompts/tooling
template/                   # Base project template for generated apps
test-kitchen/               # Agent test harness
docs/learning-mvp.md        # Learning-mode implementation details
```

## Learning Mode (MVP)

This fork includes a learning workflow layered on top of Chef:

- Route: `/learn/:track/:lesson`
- Left pane: lesson, checks, tutor
- Right pane: existing Chef workbench (code/database/try mode)
- Strict tutor policy: guidance only, no full solutions
- Visible checks + hidden evaluation with score breakdown

Set `LEARNING_MVP_ENABLED=0` to disable learning routes/APIs.

Curriculum details: [`docs/learning-mvp.md`](./docs/learning-mvp.md)

## Docker Deployment

A `Dockerfile` is provided at repository root.

### Build and run locally

```bash
docker build -t chef-learning:latest .
docker run --rm -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e VITE_CONVEX_URL=<your convex url> \
  -e CONVEX_OAUTH_CLIENT_ID=<oauth client id> \
  -e VITE_WORKOS_CLIENT_ID=<workos client id> \
  -e VITE_WORKOS_REDIRECT_URI=<public app url> \
  -e VITE_WORKOS_API_HOSTNAME=apiauth.convex.dev \
  -e LEARNING_MVP_ENABLED=1 \
  chef-learning:latest
```

### Required runtime environment for container

Required for app startup:

- `VITE_CONVEX_URL`
- `CONVEX_OAUTH_CLIENT_ID`
- `VITE_WORKOS_CLIENT_ID`
- `VITE_WORKOS_REDIRECT_URI`
- `VITE_WORKOS_API_HOSTNAME`

Required for Convex callback/auth paths:

- `CONVEX_OAUTH_CLIENT_SECRET`
- `PROVISION_HOST` (default is `https://api.convex.dev`)

Required for learning mode:

- `LEARNING_MVP_ENABLED` (`1` to enable; `0` to disable)

Optional but recommended for model generation paths:

- `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`

## Coolify Deployment (Dockerfile)

Use Coolify’s **Dockerfile** deployment mode.

### Coolify service settings

- Build pack: `Dockerfile`
- Dockerfile path: `/Dockerfile`
- Exposed port: `3000`
- Health check path: `/api/health`
- Restart policy: `unless-stopped`

### Coolify environment variables

Set the same runtime variables listed in the Docker section, at minimum:

- `VITE_CONVEX_URL`
- `CONVEX_OAUTH_CLIENT_ID`
- `CONVEX_OAUTH_CLIENT_SECRET`
- `VITE_WORKOS_CLIENT_ID`
- `VITE_WORKOS_REDIRECT_URI`
- `VITE_WORKOS_API_HOSTNAME`
- `LEARNING_MVP_ENABLED`

Recommended optional:

- `PROVISION_HOST=https://api.convex.dev`
- Provider keys for models (`ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `OPENAI_API_KEY`, `XAI_API_KEY`)
