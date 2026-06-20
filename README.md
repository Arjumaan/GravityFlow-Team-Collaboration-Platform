# GravityFlow 🌌
**AI-Powered Team Engineering Management Platform**

GravityFlow is a next-generation SaaS Command Center that acts as an intelligent control layer between Google Antigravity workspaces, GitHub repositories, and engineering teams. It provides real-time observability, AI-driven conflict detection, and an intelligent Kanban task engine.

---

## 🚀 Key Features

*   **Real-Time Workspaces:** Live streaming of terminal logs and AI agent conversations directly from developers' local Antigravity environments using WebSocket.
*   **AI Impact Analyzer:** Detects code conflicts, API mismatches, and security vulnerabilities between concurrent developer branches *before* they are merged.
*   **Intelligent PR Review:** Connects directly to GitHub to fetch diffs and uses AI (OpenAI or Anthropic) to generate a Risk Score, Merge Readiness, and line-by-line code suggestions.
*   **Task Allotment Engine:** A high-fidelity Kanban board with optimistic UI updates and real-time syncing.
*   **Team Analytics:** Recharts-powered dashboard tracking team velocity and average PR review times.

---

## 🛠️ Tech Stack

*   **Framework:** Next.js 14 (App Router)
*   **Database:** PostgreSQL with Prisma ORM
*   **Authentication:** NextAuth.js (v4) with GitHub OAuth
*   **Styling:** Tailwind CSS + shadcn/ui (Premium Dark/Glassmorphism theme)
*   **AI Integration:** Unified Service Layer (`openai`, `@anthropic-ai/sdk`)
*   **Real-Time:** WebSockets (`ws` package) + Custom Node.js Connector Daemon

---

## 💻 Getting Started

### 1. Prerequisites
*   Node.js 18+
*   PostgreSQL database (local or cloud like Supabase/Neon)
*   GitHub OAuth Application (for authentication)
*   OpenAI or Anthropic API Key (for AI features)

### 2. Environment Setup
Create a `.env` file in the root of the project:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/gravityflow"

# Authentication (NextAuth + GitHub)
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-random-string"
GITHUB_ID="your-github-client-id"
GITHUB_SECRET="your-github-client-secret"

# AI Providers (At least one is required)
OPENAI_API_KEY="sk-..."
# ANTHROPIC_API_KEY="sk-ant-..."
```

### 3. Database Initialization
Push the Prisma schema to your database and seed it with demo data:
```bash
npx prisma db push
npx tsx prisma/seed.ts
```

### 4. Start the Application
Run the Next.js development server:
```bash
npm run dev
```
Navigate to `http://localhost:3000`.

---

## 🔌 Running the Antigravity Connector Daemon

To stream live terminal data and agent logs from a developer's local environment to the GravityFlow dashboard, run the connector daemon locally.

1. Navigate to the `connector` directory:
   ```bash
   cd connector
   npm install
   ```

2. Run the connector (example):
   ```bash
   node connector.js --server ws://localhost:3000/api/ws --room alex-workspace --log-file /path/to/antigravity/overview.txt
   ```
   *Any terminal output piped into this process will be streamed to the dashboard under the `alex-workspace` room.*

---

## 🧠 Architecture Overview

1.  **Frontend Clients:** Built with React Server Components and optimized Client Hooks (`useWebSocket`).
2.  **Server Actions (`/src/app/actions`):** Used exclusively for database CRUD operations (Tasks, Team, Activity, Notifications).
3.  **AI Layer (`/src/lib/ai.ts`):** Abstracts multi-LLM vendor support. The `POST /api/ai/analyze` route securely proxies all prompt execution.
4.  **WebSocket Manager (`/src/lib/ws-manager.ts`):** A Node.js `ws` server mounted on the Next.js process for lightweight pub/sub telemetry routing.
