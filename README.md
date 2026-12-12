# NovaAgent AI — Your Inbox. Your Intelligence. Your Control.

NovaAgent AI is a standalone, installable Progressive Web App (PWA) and Agentic AI Email Management Platform built on **React + Vite + Tailwind CSS + Framer Motion**, **Node.js + Express**, **MongoDB Atlas** (`novaagentai`), **Google Gemini Function Calling**, and the **Gmail REST API** via **Google OAuth 2.0**.

It operates exclusively with authenticated Google accounts and real Gmail/Gemini/MongoDB services, without any dependency on n8n Cloud or local scripts.

---

## Core Features

- **Google OAuth 2.0 Authentication**: PKCE (S256), `state` CSRF verification, AES-256-GCM encrypted OAuth tokens at rest, and HTTP-only signed session cookies.
- **Real Gmail Workspace**:
  - **Overview**: Real Gmail `INBOX`, `UNREAD`, `SENT`, and `Drafts` statistics plus recent activity.
  - **Inbox & Unread Emails**: Paginated mailbox viewing, natural language search converted to Gmail search operators, sanitized HTML rendering, and structured AI summarization (Sender, Subject, Important Points, Deadlines, Required Actions, Relevant Dates).
  - **AI Assistant**: Bounded Gemini tool-calling agent (`get_many_messages`, `get_message`, `prepare_email`, `create_gmail_draft`, `request_email_approval`), 10-message sliding context memory, English & Tamil instruction support, and Web Speech voice-to-text input.
  - **Smart Replies**: Formal, Friendly, Concise, and Detailed styles with editable drafts, Gmail draft saving, and true Gmail threading (`threadId`, `In-Reply-To`, `References`).
  - **Email Composer & Drafts**: `To`, `CC`, `BCC`, `Subject`, `Message`, AI writing assistance, grammar correction, tone rewriting, preview mode, and real Gmail draft saving.
  - **Mandatory Human-in-the-Loop Approval**: Every outgoing email displays **Approve and Send**, **Edit**, **Reject**, and **Cancel**. Editing invalidates prior approvals and enforces a new SHA-256 content hash. Duplicate sends are blocked atomically on the server.
- **Privacy & Data Controls**: Explicit Gmail Limited Use & Gemini AI Processing Consent gate, Gmail disconnection with OAuth token revocation, and permanent stored-data deletion in **Settings**.
- **Installable PWA**: Web app manifest, 192×192 / 512×512 / maskable icons, standalone mode, iOS & Android/Desktop install guide, offline fallback page (`/offline.html`), and static-only service worker caching (never caches `/api/*`, OAuth tokens, or private emails).

---

## Architecture Overview

```mermaid
flowchart TD
    User[Authenticated User in React PWA] -->|HTTPS / Cookie| API[Express Serverless API]
    API -->|Persist Conversations & Approvals| DB[(MongoDB Atlas: novaagentai)]
    API -->|Tools: Read / Search / Draft| Gmail[Gmail REST API]
    API -->|Consented AI Processing| Gemini[Google Gemini Function Calling]
    API -->|Human Approval Card| User
    User -->|POST /api/email/approve| Verify{Owner + Expiry + SHA-256 Hash + Atomic Lock}
    Verify -->|Confirmed| Send[Gmail API messages.send]
```

Sanitized archival copies of the original n8n reference workflows are preserved in [docs/workflows/NovaAgentAI.sanitized.json](docs/workflows/NovaAgentAI.sanitized.json) and [docs/workflows/NovaAgent-SendEmail.sanitized.json](docs/workflows/NovaAgent-SendEmail.sanitized.json).

---

## Environment Setup & Local Run

1. Copy `.env.example` to `.env` and set your credentials (`GEMINI_API_KEY`, `GEMINI_MODEL`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, `APP_URL`).
2. Install dependencies, run tests, build, and start on port `3001`:

```bash
npm install
npm test
npm run build
npm start
```

Open `http://localhost:3001`.

---

## Installing as an App (PWA)

- **Android (Chrome)**: Tap **Install App** on the landing page/sidebar or open the browser menu (`⋮`) → **Install app**.
- **iPhone / iPad (Safari)**: Tap the **Share** icon → **Add to Home Screen** → **Add**.
- **Desktop (Chrome / Edge)**: Click **Install App** or the install icon in the address bar.

> **Offline Behavior**: Only public static UI assets and `/offline.html` are cached. Private emails, OAuth tokens, and `/api/*` responses are never cached; an internet connection is required for Gmail and Gemini operations.

---

## Google OAuth & Verification Status

- Required scopes: `openid`, `userinfo.email`, `userinfo.profile`, `https://www.googleapis.com/auth/gmail.readonly`, `https://www.googleapis.com/auth/gmail.compose`.
- While the Google Cloud OAuth consent screen is in **Testing** mode, only Google accounts explicitly added under **Test users** can authorize Gmail access, and refresh tokens issued in Testing mode expire after 7 days.
- Public Gmail authorization for arbitrary users requires completing Google's OAuth app verification.

---

## Deploying to Vercel

1. Push safe code to GitHub (`.gitignore` excludes `.env`, `node_modules/`, `dist/`, and private credentials).
2. Import the repository into [Vercel](https://vercel.com/) (`vercel.json` routes `/api/*` to `api/index.js` and serves `dist/`).
3. Set all 9 environment variables in Vercel Project Settings, updating:
   - `APP_URL=https://<your-vercel-domain>.vercel.app`
   - `GOOGLE_REDIRECT_URI=https://<your-vercel-domain>.vercel.app/api/auth/google/callback`
4. Add `https://<your-vercel-domain>.vercel.app/api/auth/google/callback` to **Authorized redirect URIs** in Google Cloud Console.

---
## 🔄 Email Automation Workflow

The initial n8n workflow demonstrates conditional
email automation using Webhook, IF conditions,
and Gmail integration.

![Email Automation Workflow](email-workflow.webp.jpeg)

