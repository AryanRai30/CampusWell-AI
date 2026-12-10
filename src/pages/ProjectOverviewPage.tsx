import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  Layers,
  Lock,
  Presentation,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface ProjectOverviewPageProps {
  demoMode: boolean;
  onLaunchDemoMode: () => void;
  onGoToStudentDashboard: () => void;
  onGoToAssistant: () => void;
}

const MAIN_FEATURES = [
  {
    title: 'Voluntary Student Portal & Check-ins',
    detail:
      'Students register or sign in, complete 2-minute check-ins (Mood, 1–10 Stress slider, Sleep Quality, optional reflection note), view interactive trend charts, and inspect personal history persisted in browser storage.',
  },
  {
    title: 'Explainable AI Early Warning Engine',
    detail:
      'Deterministic, transparent rules analyze multi-check-in patterns—stress spikes, repeated negative moods, poor sleep, and explicit counselor requests—to classify Green (Normal), Yellow (Needs Attention), and Red (Priority Follow-up) indicators.',
  },
  {
    title: 'Consent-Based Privacy Architecture',
    detail:
      'Check-ins stay private to the student by default. Identifiable student data is shared with counselors only when the student explicitly grants consent, with granular control over prior history sharing.',
  },
  {
    title: 'Counselor Case & Appointment Management',
    detail:
      'Authorized counselors review consent-shared cases, track independent follow-up stages (Needs Outreach, Scheduled, In Follow-up, Resolved), log private counselor notes, and schedule, reschedule, complete, or cancel appointments.',
  },
  {
    title: 'Gemini-Powered AI Support Assistant',
    detail:
      'Private student chat powered by Google Gemini on a secure server-side Express route, maintaining multi-turn context, suggesting practical coping activities, linking university resources, and enforcing deterministic crisis guardrails.',
  },
  {
    title: 'De-Identified Campus Analytics & Demo Mode',
    detail:
      'Aggregate campus-wide participation and stressor trends protect individual identities, while an isolated Presentation Demo Mode walks through all 8 end-to-end workflows without altering saved user records.',
  },
];

const IMPLEMENTED_TECH_STACK = [
  {
    layer: 'Frontend Interface',
    tools: 'React 19, TypeScript, Vite 8, Tailwind CSS v4',
    role: 'Responsive university-grade SPA with accessible forms, segmented filters, modals, and semantic design tokens.',
  },
  {
    layer: 'Data Visualization & UI Icons',
    tools: 'Recharts, Lucide React',
    role: 'Interactive student stress/balance area charts, cohort warning distribution bar charts, and campus trend lines.',
  },
  {
    layer: 'Backend Proxy Server',
    tools: 'Node.js, Express.js (server.ts)',
    role: 'Hosts API routes (/api/health, /api/support-assistant/chat, /api/early-warning/explain) and keeps Gemini secrets strictly server-side.',
  },
  {
    layer: 'Generative AI Integration',
    tools: 'Google Gemini API via @google/genai SDK (gemini-3.5-flash-lite with gemini-4-hydrogen failover)',
    role: 'Generates structured JSON conversational wellbeing replies and empathetic, non-diagnostic warning explanations with rule-based fallback.',
  },
  {
    layer: 'Prototype Data Persistence',
    tools: 'Browser localStorage (wellbeingStore.ts)',
    role: 'Persists student profiles, submitted check-ins, consent preferences, counselor follow-up logs, appointments, and private chat history locally across page reloads.',
  },
];

const EXPECTED_IMPACTS = [
  {
    heading: 'Earlier Recognition of Emerging Strain',
    body: 'Surfacing multi-week stress jumps and sleep decline helps students notice patterns early—before midterm or finals pressure escalates into crisis.',
  },
  {
    heading: 'Lower Barrier to Asking for Help',
    body: 'Voluntary check-ins, private AI guidance, and one-click counselor requests reduce stigma and simplify the first step toward university care services.',
  },
  {
    heading: 'Focused Human Counselor Triage',
    body: 'Clear Green, Yellow, and Red priority indicators paired with structured follow-up stages help campus counseling teams prioritize consented students who need timely outreach.',
  },
  {
    heading: 'Student Trust Through Explicit Consent',
    body: 'Keeping reflections private unless students opt in reinforces autonomy and separates wellbeing care from academic grading or disciplinary systems.',
  },
];

export const ProjectOverviewPage: React.FC<ProjectOverviewPageProps> = ({
  demoMode,
  onLaunchDemoMode,
  onGoToStudentDashboard,
  onGoToAssistant,
}) => {
  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-teal-700">
            Track 02 – Early Warning System · Academic Project Presentation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 headline-balance">
            CampusWell AI — Project Overview
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
            An AI-assisted Student Wellbeing Early Warning System designed to help universities
            identify students who may benefit from timely, consent-based wellbeing support.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="secondary" onClick={onGoToStudentDashboard}>
            Open Student Portal
          </Button>
          <Button variant="primary" onClick={onLaunchDemoMode}>
            <Presentation className="h-4 w-4" aria-hidden="true" />
            <span>{demoMode ? 'Demo Mode Active' : 'Launch Presentation Demo'}</span>
          </Button>
        </div>
      </div>

      {/* Key Project Identity Strip */}
      <Card padding="none">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Project Title</p>
            <p className="font-display text-base font-bold text-slate-950 mt-1">CampusWell AI</p>
            <p className="text-xs text-slate-500 mt-0.5">Student Wellbeing Prototype</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Selected Track</p>
            <p className="font-display text-base font-bold text-[#0369A1] mt-1">Track 02</p>
            <p className="text-xs text-slate-500 mt-0.5">Early Warning System</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">AI Model Integration</p>
            <p className="font-mono text-sm font-semibold text-teal-700 mt-1.5">
              gemini-3.5-flash-lite
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Server-side @google/genai SDK</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-slate-500">Core Safeguard</p>
            <p className="font-display text-base font-bold text-slate-950 mt-1">
              Consent-First
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Non-diagnostic · Voluntary</p>
          </div>
        </div>
      </Card>

      {/* Problem Statement & Proposed Solution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-[#0369A1]">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-950">
              Problem Statement
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            University students frequently experience compounding academic stress, disrupted sleep,
            and social isolation—especially around midterms, clinical rotations, and final exams.
            Traditional campus counseling centers rely heavily on reactive self-referrals, meaning
            many students wait until burnout or distress is severe before connecting with support.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            At the same time, automated monitoring tools risk eroding student trust if they feel
            surveillance-driven, opaque, or clinically overreaching. Universities need a
            transparent, voluntary early warning workflow that respects student privacy while
            connecting consented students to human care sooner.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-teal-700">
            <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-950">
              Proposed Solution
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            CampusWell AI pairs brief, voluntary student wellbeing check-ins with a transparent
            rule-based Early Warning Engine and a Gemini-powered AI Support Assistant. Rather than
            diagnosing students, the platform tracks shifts in mood, stress (1–10), and sleep
            quality across multiple check-ins and surfaces clear Green, Yellow, and Red support
            priority indicators.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Students stay in full control: check-ins and AI chats stay private unless the student
            explicitly requests counselor outreach, at which point authorized counselors gain a
            structured case view to log follow-ups, write private notes, and schedule sessions.
          </p>
        </Card>
      </div>

      {/* Main Features */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80 flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#0369A1] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Main Implemented Features
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              End-to-end capabilities built and verified across student and counselor workspaces
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
          {MAIN_FEATURES.map((feat, idx) => (
            <div
              key={feat.title}
              className={`p-6 space-y-2 ${idx >= 2 ? 'md:border-t md:border-slate-200/80' : ''}`}
            >
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-950">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">{feat.detail}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Technologies Actually Implemented */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80 flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[#0369A1] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Technologies Used
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact frontend, backend, AI, and storage stack implemented in this codebase
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 pl-6 pr-4">Layer</th>
                <th className="py-3 px-4">Implemented Technology</th>
                <th className="py-3 pl-4 pr-6">Role in CampusWell AI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-xs">
              {IMPLEMENTED_TECH_STACK.map((row) => (
                <tr key={row.layer} className="hover:bg-slate-50/70">
                  <td className="py-3.5 pl-6 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {row.layer}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[#0369A1] font-medium">{row.tools}</td>
                  <td className="py-3.5 pl-4 pr-6 text-slate-600 leading-relaxed">{row.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Gemini AI Integration & Privacy/Consent Approach */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3.5">
          <div className="flex items-center gap-2 text-[#0369A1]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-950">
              How Gemini AI Is Integrated
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong className="text-slate-900">Server-Side Security:</strong> All calls use the
              official <code className="font-mono text-slate-800">@google/genai</code> SDK inside{' '}
              <code className="font-mono text-slate-800">server.ts</code> with{' '}
              <code className="font-mono text-slate-800">process.env.GEMINI_API_KEY</code>. No API
              keys or SDK imports exist in browser code.
            </li>
            <li>
              <strong className="text-slate-900">AI Support Assistant:</strong>{' '}
              <code className="font-mono text-slate-800">POST /api/support-assistant/chat</code>{' '}
              sends structured multi-turn conversation history to{' '}
              <code className="font-mono text-slate-800">gemini-3.5-flash-lite</code> (with
              automatic failover to <code className="font-mono text-slate-800">gemini-4-hydrogen</code>)
              returning empathetic replies, practical activities, and campus resources.
            </li>
            <li>
              <strong className="text-slate-900">Early Warning Explanations:</strong>{' '}
              <code className="font-mono text-slate-800">POST /api/early-warning/explain</code>{' '}
              generates plain-language, non-diagnostic student and counselor summaries while keeping
              Green/Yellow/Red classification 100% deterministic in rule logic.
            </li>
            <li>
              <strong className="text-slate-900">Safety & Honest Fallback:</strong> Urgent
              self-harm or safety keywords trigger an immediate deterministic 911 / 988 / 24/7
              Student Care Line response. If Gemini is unavailable, a predefined wellbeing fallback
              responds and is explicitly labeled as offline fallback.
            </li>
          </ul>
          <div className="pt-2">
            <Button variant="secondary" size="sm" onClick={onGoToAssistant}>
              <span>Try Live AI Support Assistant</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </Card>

        <Card className="space-y-3.5">
          <div className="flex items-center gap-2 text-teal-700">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-950">
              Privacy & Consent Approach
            </h2>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc pl-4">
            <li>
              <strong className="text-slate-900">Private by Default:</strong> Selecting “No, I
              don’t need a counselor” keeps check-ins strictly in the student’s personal portal; no
              identifiable records appear in the Counselor Dashboard.
            </li>
            <li>
              <strong className="text-slate-900">Explicit Opt-In & Scope Control:</strong> Selecting
              “Yes, I would like counselor support” (or updating consent in Settings) lets students
              choose whether to share only consented check-ins or include prior trend history.
            </li>
            <li>
              <strong className="text-slate-900">Private AI Chat & Protected Notes:</strong> AI
              Support Assistant transcripts stay private in the student’s browser unless the student
              explicitly opts into sharing a snippet during counselor handoff. Counselor notes are
              restricted to the Counselor view.
            </li>
            <li>
              <strong className="text-slate-900">Academic Prototype Scope:</strong> This prototype
              stores state locally in browser <code className="font-mono text-slate-800">localStorage</code>{' '}
              with client-side role switching for presentation; production campus deployment would
              add university SSO authentication, encrypted server-side database storage, and
              role-verified backend APIs.
            </li>
          </ul>
        </Card>
      </div>

      {/* Expected Impact on Student Wellbeing */}
      <Card padding="none">
        <div className="px-6 py-5 border-b border-slate-200/80 flex items-center gap-2">
          <HeartHandshake className="h-4 w-4 text-teal-700 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-950">
              Expected Impact on Student Wellbeing
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              How voluntary early warning and human-led outreach support healthier campus communities
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80">
          {EXPECTED_IMPACTS.map((item, idx) => (
            <div
              key={item.heading}
              className={`p-6 space-y-1.5 ${idx >= 2 ? 'sm:border-t sm:border-slate-200/80' : ''}`}
            >
              <h3 className="font-display text-sm font-semibold text-slate-950">{item.heading}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
