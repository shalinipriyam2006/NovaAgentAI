import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Download,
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

const ARCHITECTURE_TABS = [
  {
    id: 'assistant',
    label: 'AI Assistant',
    title: 'Natural Language & Tamil-to-English Drafting',
    prompt:
      'என் பேராசிரியருக்கு தொழில்நுட்ப workshop-க்கு அனுமதி கேட்டு ஒரு email தயார் செய்',
    outputTitle: 'Agentic Tool Pipeline',
    outputBody:
      '1. Gemini understands Tamil/English intent and checks missing recipient.\n2. Calls prepare_email → create_gmail_draft → request_email_approval.\n3. Renders locked preview with Approve and Send, Edit, Reject, and Cancel.',
  },
  {
    id: 'summary',
    label: 'Smart Summary',
    title: 'Grounded Email Summarization',
    prompt: 'Summarize unread emails and extract deadlines',
    outputTitle: 'Strict Anti-Hallucination Extraction',
    outputBody:
      '• Reads real Gmail messages via get_many_messages & get_message.\n• Extracts Sender, Subject, Important Points, Deadlines, Required Actions, and Dates.\n• Treats incoming email HTML/text strictly as untrusted data.',
  },
  {
    id: 'approval',
    label: 'Human Approval',
    title: 'Cryptographically Verified Sending Gate',
    prompt: 'Threaded Reply + Gmail Draft Ready',
    outputTitle: 'Backend Enforces Explicit Approval',
    outputBody:
      '• Recipient, CC/BCC, Subject, Body & Thread ID locked via SHA-256 hash.\n• AI model has zero direct access to sendGmailMessage.\n• Approve and Send → atomic single-send lock via Gmail API.\n• Edit / Reject / Cancel → immediately invalidates pending approval.',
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
    desc: 'Ask "Find internship-related emails" or "Show unread emails today" and convert into valid Gmail queries.',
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
    title: 'Sign in with Google',
    desc: 'Authenticate securely via Google OAuth 2.0 with PKCE and authorize Gmail read and compose permissions.',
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
  'React + Vite PWA',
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
  pwa,
  themeMode,
  onChangeThemeMode,
  onEnterWorkspace,
  onOpenPrivacy,
  onOpenInstall,
}) {
  const [activeTab, setActiveTab] = useState('assistant');
  const currentTab =
    ARCHITECTURE_TABS.find((t) => t.id === activeTab) || ARCHITECTURE_TABS[0];
  const isAuthenticated = Boolean(auth?.authenticated);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      onEnterWorkspace('overview');
    } else {
      window.location.href = '/api/auth/google';
    }
  };

  return (
    <div className="min-h-screen bg-ice text-slate-900 dark:bg-midnight dark:text-ice">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-ice/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-midnight/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <NovaLogo size={34} />
            <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
              NovaAgent AI
            </span>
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

            {!pwa?.isInstalled && (
              <button
                type="button"
                onClick={onOpenInstall}
                className="hidden items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-deepslate sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            )}

            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-700"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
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
              Your Inbox. Your Intelligence.{' '}
              <span className="bg-gradient-to-r from-brand-500 to-accent-500 bg-clip-text text-transparent">
                Your Control.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-silver">
              NovaAgent AI connects securely with Gmail and Google Gemini to search your inbox with
              natural language, summarize long threads without hallucinations, draft threaded smart
              replies, and enforce explicit human approval before any email is sent.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('inbox')}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Signed in as {auth.user?.email}</span>
                </button>
              ) : (
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-white dark:hover:bg-slate-800"
                >
                  <KeyRound className="h-4 w-4 text-brand-500" />
                  <span>Sign in with Google</span>
                </a>
              )}

              {!pwa?.isInstalled && (
                <button
                  type="button"
                  onClick={onOpenInstall}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-deepslate dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="h-4 w-4 text-accent-500" />
                  <span>Install App</span>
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

      {/* Architecture Showcase */}
      <section className="border-y border-slate-200/80 bg-white/70 py-14 dark:border-slate-800/80 dark:bg-deepslate/40">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Agentic Architecture &amp; Safeguards
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-silver">
              Explore how NovaAgent AI separates intelligent drafting from verified Gmail execution.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-2">
            {ARCHITECTURE_TABS.map((tab) => (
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
            <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-500">
                {currentTab.label}
              </div>
              <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
                {currentTab.title}
              </h3>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-deepslate/70">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-silver">
                  Example Command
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
            A standalone, installable email intelligence platform powered by Google Gemini and Gmail
            API.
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
              <span>Security &amp; Privacy</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Privacy &amp; Safety by Design
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-silver">
              NovaAgent AI treats incoming emails as untrusted data, obtains explicit user consent
              before AI mailbox processing, and strictly separates AI drafting from Gmail sending.
            </p>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-midnight"
            >
              Read Privacy Policy &amp; Limited Use Disclosure
            </button>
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
                <strong>Full Data Control:</strong> Toggle AI processing consent, disconnect Gmail,
                or delete all stored user data anytime from Settings.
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
            <span className="font-semibold text-slate-800 dark:text-white">NovaAgent AI</span>
            <span>— Your Inbox. Your Intelligence. Your Control.</span>
          </div>
          <div className="flex items-center gap-4">
            <button type="button" onClick={onOpenPrivacy} className="hover:text-brand-500">
              Privacy Policy
            </button>
            {!pwa?.isInstalled && (
              <button type="button" onClick={onOpenInstall} className="hover:text-brand-500">
                Install App
              </button>
            )}
            <button
              type="button"
              onClick={handleGetStarted}
              className="font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              {isAuthenticated ? 'Open Workspace' : 'Sign in with Google'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
