import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Inbox,
  KeyRound,
  Languages,
  Lock,
  MailCheck,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ThemeSwitcher } from '../ThemeSwitcher.jsx';
import { HeroEmailIllustration } from '../illustrations/HeroEmailIllustration.jsx';
import { NovaLogo } from '../illustrations/NovaLogo.jsx';

const PREVIEW_TABS = [
  {
    id: 'assistant',
    label: 'AI Assistant',
    title: 'Natural Language & Tamil-to-English Drafting',
    prompt: 'என் பேராசிரியருக்கு தொழில்நுட்ப workshop-க்கு அனுமதி கேட்டு ஒரு email அனுப்பு (ananya.rao@university.edu)',
    outputTitle: 'Generated Professional English Draft',
    outputBody:
      'To: ananya.rao@university.edu\nSubject: Request for Permission to Attend Technical Workshop\n\nDear Dr. Ananya Rao,\n\nI am writing to kindly request your permission to attend the upcoming technical workshop. I will ensure all coursework responsibilities remain on schedule.\n\nWarm regards,\nStudent',
  },
  {
    id: 'summary',
    label: 'Smart Summary',
    title: 'Grounded Email Summarization',
    prompt: 'Summarize unread internship interview email',
    outputTitle: 'Structured Summary (Zero Hallucinated Facts)',
    outputBody:
      '• Sender: Talent Acquisition <careers@cloudscale.example.com>\n• Important Points: Invited to 45-minute technical interview for Software Engineering Internship\n• Deadlines: Respond by December 13, 2026\n• Required Actions: Share two available slots between Dec 15–17 (10 AM – 5 PM IST)',
  },
  {
    id: 'approval',
    label: 'Human Approval',
    title: 'Cryptographically Verified Sending Gate',
    prompt: 'Threaded Reply + Gmail Draft Ready',
    outputTitle: 'Backend Enforces Explicit Approval',
    outputBody:
      '• Recipient & Thread ID locked via SHA-256 content hash\n• AI model cannot invoke send_email directly\n• Approve and Send → atomic single-send lock via Gmail API\n• Edit / Reject / Cancel → immediately invalidates pending token',
  },
];

const FEATURES = [
  {
    icon: Bot,
    title: 'Tool-Calling AI Agent',
    desc: 'Reads, searches, drafts, and prepares approvals through a bounded Gemini function-calling loop.',
  },
  {
    icon: Search,
    title: 'Natural Language Search',
    desc: 'Ask "Find internship-related emails" or "Show unread emails today" and translate directly into Gmail queries.',
  },
  {
    icon: MailCheck,
    title: 'Grounded Summaries',
    desc: 'Extracts sender, key points, deadlines, required actions, and dates without inventing missing details.',
  },
  {
    icon: Sparkles,
    title: 'Threaded Smart Replies',
    desc: 'Generates formal, friendly, concise, or detailed replies with true Gmail Thread ID and In-Reply-To headers.',
  },
  {
    icon: Languages,
    title: 'Tamil & English Input',
    desc: 'Write instructions in Tamil or English and receive polished, natural English emails ready for review.',
  },
  {
    icon: ShieldCheck,
    title: 'Mandatory Human Approval',
    desc: 'Every outgoing email displays an exact preview with Approve and Send, Edit, Reject, and Cancel controls.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Connect Gmail or Try Demo',
    desc: 'Explore immediately in isolated Demo Mode, or authorize your own Gmail via Google OAuth 2.0 with PKCE.',
  },
  {
    step: '02',
    title: 'Read, Search & Draft with AI',
    desc: 'Summarize threads, search with natural language, or draft new emails from English, Tamil, or voice commands.',
  },
  {
    step: '03',
    title: 'Review the Locked Preview',
    desc: 'Inspect recipient, CC/BCC, subject, and body. Edit inline if needed—any change requires fresh approval.',
  },
  {
    step: '04',
    title: 'Approve to Send Safely',
    desc: 'Click Approve and Send to execute delivery through Gmail API with duplicate-send protection.',
  },
];

const TECH_STACK = [
  'React + Vite',
  'Tailwind CSS',
  'Framer Motion',
  'Node.js + Express',
  'MongoDB Atlas',
  'Google Gemini API',
  'Gmail API + OAuth 2.0',
  'Vercel Serverless',
];

export function LandingPage({
  auth,
  themeMode,
  onChangeThemeMode,
  onEnterWorkspace,
  onOpenSetupInfo,
}) {
  const [activeTab, setActiveTab] = useState('assistant');
  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];
  const googleConfigured = auth?.capabilities?.googleOAuthConfigured;
  const isLive = auth?.mode === 'live' && auth?.authenticated;

  return (
    <div className="min-h-screen bg-ice text-slate-900 dark:bg-midnight dark:text-ice">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-ice/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-midnight/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NovaLogo size={34} />
            <div>
              <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                NovaAgent AI
              </span>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 dark:text-silver md:flex">
            <a href="#features" className="transition hover:text-brand-500">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-brand-500">
              How It Works
            </a>
            <a href="#security" className="transition hover:text-brand-500">
              Privacy &amp; Security
            </a>
            <a href="#stack" className="transition hover:text-brand-500">
              Stack
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeSwitcher themeMode={themeMode} onChangeMode={onChangeThemeMode} compact />
            <button
              type="button"
              onClick={() => onEnterWorkspace('assistant')}
              className="hidden rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-deepslate sm:inline-flex"
            >
              Try Demo
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-700"
            >
              <span>{isLive ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-medium text-brand-700 dark:text-brand-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Human-in-the-Loop Agentic Email Platform</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl sm:leading-[1.12]">
              Your Inbox. Reimagined with{' '}
              <span className="bg-gradient-to-r from-brand-500 to-accent-500 bg-clip-text text-transparent">
                Intelligence.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-silver">
              NovaAgent AI brings Gemini tool-calling intelligence directly to your email workflow.
              Search with natural language, summarize long threads without hallucinations, draft
              threaded smart replies, and approve every single outgoing message before Gmail sends
              it.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace('overview')}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterWorkspace('assistant')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-white dark:hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4 text-accent-500" />
                <span>Try Demo</span>
              </button>

              {isLive ? (
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('inbox')}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Connected: {auth.user?.email}</span>
                </button>
              ) : googleConfigured ? (
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <KeyRound className="h-4 w-4 text-brand-500" />
                  <span>Connect Gmail</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenSetupInfo}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <KeyRound className="h-4 w-4 text-brand-500" />
                  <span>Connect Gmail</span>
                </button>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="flex justify-center"
          >
            <HeroEmailIllustration className="w-full max-w-md drop-shadow-xl" />
          </motion.div>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section className="border-y border-slate-200/80 bg-white/70 py-14 dark:border-slate-800/80 dark:bg-deepslate/40">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Interactive Workspace Preview
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-silver">
              Inspect how NovaAgent AI separates intelligent drafting from verified execution.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {PREVIEW_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-silver dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <motion.div
            key={currentTab.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700/80 dark:bg-midnight"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-brand-500">
                  {currentTab.label}
                </div>
                <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
                  {currentTab.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onEnterWorkspace(activeTab === 'summary' ? 'inbox' : 'assistant')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600/10 px-3 py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-brand-600/20 dark:text-brand-400"
              >
                <span>Open in Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-deepslate/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-silver">
                  Input / Trigger
                </div>
                <p className="mt-2 text-sm text-slate-800 dark:text-slate-100">
                  {currentTab.prompt}
                </p>
              </div>
              <div className="rounded-xl border border-brand-500/20 bg-brand-500/5 p-4 dark:bg-brand-500/10">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                  {currentTab.outputTitle}
                </div>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  {currentTab.outputBody}
                </pre>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Built for Real Email Productivity
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-silver">
            Every workflow from your n8n prototype upgraded into an independent, full-stack
            serverless application.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-deepslate/70"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-silver">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-200/80 bg-white/70 py-16 dark:border-slate-800/80 dark:bg-deepslate/40"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            How It Works
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-midnight"
              >
                <div className="text-xs font-bold text-brand-500">{item.step}</div>
                <h3 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-silver">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section id="security" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-deepslate/80 md:grid-cols-2 md:p-8">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-500">
              <Lock className="h-3.5 w-3.5" />
              <span>Security Architecture</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Privacy &amp; Safety by Design
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-silver">
              NovaAgent AI treats incoming emails as untrusted data and strictly separates AI
              drafting from backend email execution.
            </p>
          </div>

          <ul className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                <strong>AES-256-GCM Encrypted OAuth Tokens:</strong> Google access and refresh tokens
                are encrypted at rest, paired with PKCE S256 and signed HTTP-only cookies.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                <strong>SHA-256 Content-Locked Approvals:</strong> Editing any recipient, subject,
                or message automatically invalidates prior approval and requires fresh confirmation.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                <strong>Prompt-Injection &amp; XSS Defense:</strong> Email HTML is sanitized and
                model prompts isolate email text inside untrusted data delimiters.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                <strong>Isolated Demo Mode:</strong> Visitors can test all workflows safely using
                sample data without accessing your personal Gmail account.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Technology Stack & Footer */}
      <section id="stack" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 dark:border-slate-800 dark:bg-deepslate/60">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-silver">
            <Cpu className="h-4 w-4 text-brand-500" />
            <span>Technology Stack</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {TECH_STACK.map((tech) => (
              <span
                key={tech}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-midnight dark:text-slate-300"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-xs text-slate-500 dark:border-slate-800 dark:text-silver">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <NovaLogo size={24} />
            <span className="font-semibold text-slate-800 dark:text-white">NovaAgent AI V2.0</span>
            <span>— Your Inbox. Reimagined with Intelligence.</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenSetupInfo}
              className="hover:text-brand-500"
            >
              OAuth &amp; Setup Info
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('overview')}
              className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              <Inbox className="h-3.5 w-3.5" />
              Launch Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
