# NovaAgent AI V2.0 — Your Inbox. Reimagined with Intelligence.

NovaAgent AI V2.0 is a standalone, production-oriented **Agentic AI Email Management Platform** with Gemini-powered inbox reading, natural language search, grounded email summarization, threaded smart replies, English/Tamil drafting, and mandatory human-in-the-loop approval.

Originally prototyped on n8n Cloud (`NovaAgentAI` and `NovaAgent-SendEmail`), NovaAgent AI V2.0 removes all dependencies on n8n Cloud subscriptions, hosted workflows, or webhook URLs and runs independently as a serverless-compatible full-stack application on **React + Vite + Tailwind CSS + Framer Motion**, **Node.js + Express**, **MongoDB Atlas**, **Google Gemini Function Calling**, and the **Gmail REST API** via **Google OAuth 2.0**.

---

## Features Implemented (V2.0)

### 1. Premium Landing Page & Design System
- Custom **NovaAgent AI** SVG logo, abstract 3D-inspired email envelope & orbital AI graphics, and empty-state/delivery animations.
- Color palette: Midnight Navy (`#0B1120`), Deep Slate (`#151E30`), Electric Blue (`#3B82F6`), Soft Violet (`#8B5CF6`), Ice White (`#F8FAFC`), Cool Silver (`#94A3B8`) with **Plus Jakarta Sans** & **Inter** typography.
- **Dark, Light, and System** theme modes, respecting `prefers-reduced-motion`.
- Interactive Workspace Preview, Feature Showcase, How It Works, Security Architecture, and Stack sections (zero fabricated reviews or user counts).

### 2. Full 10-Section Application Workspace
- **Overview**: Real Gmail counts (`INBOX`, `UNREAD`, `SENT`, `Drafts`) in Live Mode; clearly labeled sample metrics in Demo Mode.
- **AI Assistant**: Bounded Gemini tool-calling agent (`get_many_messages`, `get_message`, `prepare_email`, `create_gmail_draft`, `request_email_approval`), 10-message sliding context window, Tamil & English instruction support, browser Speech Recognition voice-to-text, and inline Human Approval cards.
- **Inbox & Unread Emails**: Paginated mailbox reading, natural language search converted to Gmail queries, safe sanitized HTML/plain-text email viewer, and one-click structured AI summarization.
- **Smart Replies**: Style selection (`formal`, `friendly`, `concise`, `detailed`), editable drafts, copy, Save Gmail Draft, and Send for Approval with true Gmail `threadId`, `In-Reply-To`, and `References` headers.
- **Drafts & Email Composer**: `To`, `CC`, `BCC`, `Subject`, `Message`, AI writing assistance (Generate from English/Tamil, Fix Grammar, Rewrite Tone), live Preview, Save Draft, and Send for Approval.
- **Sent Emails**: Displays real sent Gmail messages in Live Mode or simulated sent messages in Demo Mode.
- **Email Activity**: Audited execution log (`draft_created`, `approval_requested`, `approved_and_sent`, `rejected`, `cancelled`, `edited`, `duplicate_blocked`, `send_failed`) and pending approval queue.
- **Conversation History**: Persistent per-user conversations in MongoDB Atlas.
- **Settings**: Theme selector, default tone/language preferences, Gmail OAuth scope/token diagnostics, and environment readiness status.

### 3. Human-in-the-Loop Approval Gate
- Gemini has **zero access** to any sending tool.
- Every outgoing email displays **Approve and Send**, **Edit**, **Reject**, and **Cancel** buttons.
- **Edit** supersedes the previous approval and generates a new SHA-256 content hash requiring fresh approval.
- Atomic status transitions (`pending` → `sending` → `approved_sent`) prevent duplicate sends.

---

## Gmail Authentication Root Cause & Fix Summary

When upgrading from V1.0 to V2.0, we diagnosed the key causes of Gmail authentication and sending failures:
1. **Insufficient V1 OAuth Scope**: V1 requested only `gmail.compose`, which cannot list, search, or read inbox emails (`users.messages.list`, `users.messages.get`, `labels.*`). V2.0 requests both **`gmail.readonly`** and **`gmail.compose`**, inspects `user.oauthScope` on every request, and prompts a one-click **Reconnect Gmail** if permissions are incomplete, expired, or revoked.
2. **Missing Threading & CC/BCC Headers**: V2.0 extends `buildRawMimeMessage` and Gmail API calls with `Cc`, `Bcc`, `In-Reply-To`, `References`, and `threadId` for true Gmail threaded replies.
3. **Actionable Gmail Error Classification**: `classifyGmailError` distinguishes `GMAIL_API_DISABLED`, `INSUFFICIENT_SCOPES`, `OAUTH_REVOKED_OR_EXPIRED`, and `GMAIL_RATE_LIMIT` instead of masking errors or faking delivery.

---

## Environment Variables & Setup

Copy [.env.example](.env.example) to `.env` for local development (or set them in Vercel Project Settings):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio API key |
| `GEMINI_MODEL` | Configurable Gemini model (e.g. `gemini-2.5-flash`) |
| `MONGODB_URI` | MongoDB Atlas M0 connection string |
| `GOOGLE_CLIENT_ID` | Google Cloud OAuth 2.0 Web Client ID |
| `GOOGLE_CLIENT_SECRET` | Google Cloud OAuth 2.0 Client Secret |
| `GOOGLE_REDIRECT_URI` | `http://localhost:5173/api/auth/google/callback` (local) or `https://<app>.vercel.app/api/auth/google/callback` (prod) |
| `SESSION_SECRET` | 64-hex-char HMAC cookie signing secret |
| `TOKEN_ENCRYPTION_KEY` | 64-hex-char AES-256-GCM token encryption key |
| `APP_URL` | `http://localhost:5173` (local) or `https://<app>.vercel.app` (prod) |

---

## Local Development & Testing

```bash
npm install
npm run dev       # Frontend (5173) + Backend API (3001)
npm test          # Run automated unit & API integration tests
npm run build     # Build production Vite bundle into dist/
```

---

## Google OAuth 2.0 Configuration

1. In [Google Cloud Console](https://console.cloud.google.com/), enable the **Gmail API**.
2. Configure the **OAuth consent screen** (External):
   - Add scopes: `openid`, `userinfo.email`, `userinfo.profile`, `https://www.googleapis.com/auth/gmail.readonly`, `https://www.googleapis.com/auth/gmail.compose`.
   - Under **Test users**, add your Gmail address (and any testers) while Publishing Status is **Testing**.
3. Create an **OAuth 2.0 Client ID** (Web application):
   - Authorized JavaScript origins: `http://localhost:5173` and `https://<your-vercel-domain>.vercel.app`
   - Authorized redirect URIs:
     - `http://localhost:5173/api/auth/google/callback`
     - `https://<your-vercel-domain>.vercel.app/api/auth/google/callback`

> **OAuth Testing Notice**: While your app is in **Testing** mode, only Google accounts explicitly listed under **Test users** can authorize Gmail access. Unrestricted public Gmail authorization requires completing Google's OAuth app verification. Visitors without Google login can use **Public Demo Mode** safely.

---

## Deploying to GitHub & Vercel (Free Hobby Plan)

1. Push the repository to GitHub (`.gitignore` excludes `.env`, `node_modules`, and `dist`).
2. Import the GitHub repository in [Vercel](https://vercel.com/) (Framework Preset: **Vite**; [vercel.json](vercel.json) routes `/api/*` to [api/index.js](api/index.js)).
3. Add all 9 environment variables in Vercel Project Settings with your production `APP_URL` and `GOOGLE_REDIRECT_URI`.
4. Deploy and add the production callback URL to Google Cloud Console → **Authorized redirect URIs**.

> **Free-Tier Limits**: Vercel Hobby serverless functions enforce execution timeouts (configured at `maxDuration: 30` in `vercel.json`) and cold starts; MongoDB Atlas M0 provides 512 MB shared storage; Gemini & Gmail APIs apply standard per-minute quotas.

---

## Security & Privacy Highlights

- Private inbox emails from Gmail are **never** stored in MongoDB unnecessarily—only conversations, drafts, approval records, user preferences, and redacted execution logs are persisted.
- All incoming email content is treated as untrusted data: HTML is sanitized via `sanitizeEmailHtml`, and AI prompts isolate email bodies inside `<UNTRUSTED_EMAIL_DATA>` delimiters.
- Sanitized workflow archives (without secrets, credentials, or webhook URLs) are kept in [docs/workflows/NovaAgentAI.sanitized.json](docs/workflows/NovaAgentAI.sanitized.json) and [docs/workflows/NovaAgent-SendEmail.sanitized.json](docs/workflows/NovaAgent-SendEmail.sanitized.json).
